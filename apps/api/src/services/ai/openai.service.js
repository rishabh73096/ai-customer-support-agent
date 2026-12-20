const env = require("../../config/env");
const { getOpenAIClient } = require("../../config/openai");
const ApiError = require("../../utils/ApiError");

const MAX_TOOL_ROUNDS = 5;

function ensureModelConfigured() {
  if (!env.openaiModel) {
    throw new ApiError(
      500,
      "AI model is not configured (missing OPENAI_MODEL).",
      "AI_CONFIGURATION_ERROR"
    );
  }
  return env.openaiModel;
}

function normalizeOpenAIError(error) {
  if (error instanceof ApiError) {
    return error;
  }

  if (error?.name === "AbortError") {
    return new ApiError(504, "AI request timed out or was cancelled.", "AI_TIMEOUT");
  }

  const status = error?.status;
  const code = error?.code || error?.type;

  if (code === "insufficient_quota" || code === "credit_balance_exhausted") {
    return new ApiError(
      503,
      "OpenAI API credits exhausted. Please check your OpenAI billing and quota.",
      "AI_QUOTA_EXCEEDED"
    );
  }
  if (status === 401 || status === 403) {
    return new ApiError(502, "AI provider authentication failed.", "AI_AUTH_ERROR");
  }
  if (status === 429) {
    return new ApiError(
      503,
      "AI service is temporarily rate-limited. Please try again shortly.",
      "AI_RATE_LIMITED"
    );
  }
  if (status >= 400 && status < 500) {
    return new ApiError(
      502,
      "Your request could not be processed by the AI service. Please rephrase your support question and try again.",
      "AI_BAD_REQUEST"
    );
  }

  return new ApiError(
    502,
    "Failed to generate a response from the AI service.",
    "AI_UPSTREAM_ERROR"
  );
}

function extractUsage(rawUsage) {
  if (!rawUsage || typeof rawUsage !== "object") return null;
  const inputTokens =
    typeof rawUsage.input_tokens === "number"
      ? rawUsage.input_tokens
      : typeof rawUsage.prompt_tokens === "number"
        ? rawUsage.prompt_tokens
        : null;
  const outputTokens =
    typeof rawUsage.output_tokens === "number"
      ? rawUsage.output_tokens
      : typeof rawUsage.completion_tokens === "number"
        ? rawUsage.completion_tokens
        : null;
  const totalTokens =
    typeof rawUsage.total_tokens === "number" ? rawUsage.total_tokens : null;

  if (inputTokens === null && outputTokens === null && totalTokens === null) {
    return null;
  }
  return { inputTokens, outputTokens, totalTokens };
}

function mergeUsage(acc, next) {
  if (!next) return acc;
  if (!acc) return { ...next };
  return {
    inputTokens:
      acc.inputTokens !== null || next.inputTokens !== null
        ? (acc.inputTokens || 0) + (next.inputTokens || 0)
        : null,
    outputTokens:
      acc.outputTokens !== null || next.outputTokens !== null
        ? (acc.outputTokens || 0) + (next.outputTokens || 0)
        : null,
    totalTokens:
      acc.totalTokens !== null || next.totalTokens !== null
        ? (acc.totalTokens || 0) + (next.totalTokens || 0)
        : null,
  };
}

function toChatCompletionTools(tools = []) {
  return tools.map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }));
}

async function generateWithChatCompletions({
  client,
  model,
  instructions,
  input,
  tools,
  executeTool,
  context,
  signal,
}) {
  const messages = [{ role: "system", content: instructions }, ...input];
  const chatTools = tools?.length ? toChatCompletionTools(tools) : undefined;
  const toolRecords = [];
  let totalUsage = null;

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const completion = await client.chat.completions.create(
      {
        model,
        messages,
        ...(chatTools ? { tools: chatTools } : {}),
        max_tokens: env.openaiMaxOutputTokens,
      },
      signal ? { signal } : undefined
    );

    totalUsage = mergeUsage(totalUsage, extractUsage(completion?.usage));
    const choiceMessage = completion?.choices?.[0]?.message;
    const toolCalls = choiceMessage?.tool_calls;

    if (!toolCalls || toolCalls.length === 0 || !executeTool) {
      const text = choiceMessage?.content?.trim();
      if (!text) {
        throw new ApiError(502, "AI service returned an empty response.", "AI_EMPTY_RESPONSE");
      }
      return { text, toolRecords, usage: totalUsage };
    }

    messages.push(choiceMessage);

    for (const tc of toolCalls) {
      const execResult = await executeTool({
        name: tc.function?.name,
        rawArguments: tc.function?.arguments,
        callId: tc.id,
        context,
      });
      toolRecords.push(execResult.record);
      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: execResult.output,
      });
    }
  }

  throw new ApiError(
    502,
    "Exceeded maximum tool execution rounds.",
    "AI_TOOL_LOOP_LIMIT"
  );
}

async function* streamWithChatCompletions({
  client,
  model,
  instructions,
  input,
  tools,
  executeTool,
  context,
  signal,
}) {
  const messages = [{ role: "system", content: instructions }, ...input];
  const chatTools = tools?.length ? toChatCompletionTools(tools) : undefined;
  const toolRecords = [];
  let totalUsage = null;

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    if (signal?.aborted) return;

    const basePayload = {
      model,
      messages,
      ...(chatTools ? { tools: chatTools } : {}),
      max_tokens: env.openaiMaxOutputTokens,
      stream: true,
    };

    let stream;
    try {
      stream = await client.chat.completions.create(
        {
          ...basePayload,
          stream_options: { include_usage: true },
        },
        signal ? { signal } : undefined
      );
    } catch (err) {
      const msg = String(err?.message || "").toLowerCase();
      if (
        err?.status === 400 &&
        (msg.includes("stream_options") || msg.includes("include_usage"))
      ) {
        stream = await client.chat.completions.create(
          basePayload,
          signal ? { signal } : undefined
        );
      } else {
        throw err;
      }
    }

    let assistantContent = "";
    const toolCallMap = new Map();

    for await (const chunk of stream) {
      if (signal?.aborted) return;

      if (chunk?.usage) {
        totalUsage = mergeUsage(totalUsage, extractUsage(chunk.usage));
      }

      const delta = chunk?.choices?.[0]?.delta;
      if (!delta) continue;

      if (typeof delta.content === "string" && delta.content.length > 0) {
        assistantContent += delta.content;
        yield { type: "response.output_text.delta", delta: delta.content };
      }

      if (Array.isArray(delta.tool_calls)) {
        for (const tcDelta of delta.tool_calls) {
          const idx = tcDelta.index ?? 0;
          if (!toolCallMap.has(idx)) {
            toolCallMap.set(idx, {
              id: tcDelta.id || `call_${round}_${idx}`,
              type: "function",
              function: { name: "", arguments: "" },
            });
          }
          const entry = toolCallMap.get(idx);
          if (tcDelta.id) entry.id = tcDelta.id;
          if (tcDelta.extra_content) {
            entry.extra_content = tcDelta.extra_content;
          }
          if (tcDelta.function?.name) {
            entry.function.name += tcDelta.function.name;
          }
          if (tcDelta.function?.arguments) {
            entry.function.arguments += tcDelta.function.arguments;
          }
        }
      }
    }

    const collectedToolCalls = Array.from(toolCallMap.values());
    if (collectedToolCalls.length === 0 || !executeTool) {
      yield { type: "response.completed", toolRecords, usage: totalUsage };
      return;
    }

    messages.push({
      role: "assistant",
      ...(assistantContent ? { content: assistantContent } : { content: null }),
      tool_calls: collectedToolCalls,
    });

    for (const tc of collectedToolCalls) {
      const execResult = await executeTool({
        name: tc.function.name,
        rawArguments: tc.function.arguments,
        callId: tc.id,
        context,
      });
      toolRecords.push(execResult.record);
      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: execResult.output,
      });
    }
  }

  throw new ApiError(
    502,
    "Exceeded maximum tool execution rounds.",
    "AI_TOOL_LOOP_LIMIT"
  );
}

async function generateResponse({
  instructions,
  input,
  tools,
  executeTool,
  context,
  signal,
}) {
  const client = getOpenAIClient();
  const model = ensureModelConfigured();

  try {
    if (env.openaiBaseUrl) {
      return await generateWithChatCompletions({
        client,
        model,
        instructions,
        input,
        tools,
        executeTool,
        context,
        signal,
      });
    }

    const currentInput = [...input];
    const toolRecords = [];
    let totalUsage = null;

    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const response = await client.responses.create(
        {
          model,
          instructions,
          input: currentInput,
          ...(tools?.length ? { tools } : {}),
          max_output_tokens: env.openaiMaxOutputTokens,
        },
        signal ? { signal } : undefined
      );

      totalUsage = mergeUsage(totalUsage, extractUsage(response?.usage));
      const outputItems = Array.isArray(response?.output) ? response.output : [];
      const functionCalls = outputItems.filter(
        (item) => item?.type === "function_call"
      );

      if (functionCalls.length === 0 || !executeTool) {
        const text = response?.output_text?.trim();
        if (!text) {
          throw new ApiError(
            502,
            "AI service returned an empty response.",
            "AI_EMPTY_RESPONSE"
          );
        }
        return { text, toolRecords, usage: totalUsage };
      }

      currentInput.push(...outputItems);

      for (const call of functionCalls) {
        const execResult = await executeTool({
          name: call.name,
          rawArguments: call.arguments,
          callId: call.call_id,
          context,
        });
        toolRecords.push(execResult.record);
        currentInput.push({
          type: "function_call_output",
          call_id: call.call_id,
          output: execResult.output,
        });
      }
    }

    throw new ApiError(
      502,
      "Exceeded maximum tool execution rounds.",
      "AI_TOOL_LOOP_LIMIT"
    );
  } catch (error) {
    throw normalizeOpenAIError(error);
  }
}

async function* streamWithResponsesApi({
  client,
  model,
  instructions,
  input,
  tools,
  executeTool,
  context,
  signal,
}) {
  const currentInput = [...input];
  const toolRecords = [];
  let totalUsage = null;

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    if (signal?.aborted) return;

    const stream = await client.responses.create(
      {
        model,
        instructions,
        input: currentInput,
        ...(tools?.length ? { tools } : {}),
        max_output_tokens: env.openaiMaxOutputTokens,
        stream: true,
      },
      signal ? { signal } : undefined
    );

    const outputItems = [];
    const functionCallMap = new Map();

    for await (const event of stream) {
      if (signal?.aborted) return;

      if (
        event.type === "response.output_text.delta" &&
        typeof event.delta === "string"
      ) {
        yield { type: "response.output_text.delta", delta: event.delta };
      } else if (event.type === "response.output_item.done" && event.item) {
        outputItems.push(event.item);
        if (event.item.type === "function_call") {
          functionCallMap.set(
            event.item.call_id || event.item.id,
            event.item
          );
        }
      } else if (event.type === "response.completed") {
        if (event.response?.usage) {
          totalUsage = mergeUsage(totalUsage, extractUsage(event.response.usage));
        }
        if (event.response?.output) {
          if (outputItems.length === 0) {
            outputItems.push(...event.response.output);
          }
          for (const item of event.response.output) {
            if (item?.type === "function_call") {
              const key = item.call_id || item.id;
              if (!functionCallMap.has(key)) {
                functionCallMap.set(key, item);
              }
            }
          }
        }
      } else if (event.type === "error") {
        throw new ApiError(
          502,
          event.message || "Streaming error from AI service.",
          "AI_STREAM_ERROR"
        );
      }
    }

    const functionCalls = Array.from(functionCallMap.values());
    if (functionCalls.length === 0 || !executeTool) {
      yield { type: "response.completed", toolRecords, usage: totalUsage };
      return;
    }

    currentInput.push(...(outputItems.length > 0 ? outputItems : functionCalls));

    for (const call of functionCalls) {
      const execResult = await executeTool({
        name: call.name,
        rawArguments: call.arguments,
        callId: call.call_id,
        context,
      });
      toolRecords.push(execResult.record);
      currentInput.push({
        type: "function_call_output",
        call_id: call.call_id,
        output: execResult.output,
      });
    }
  }

  throw new ApiError(
    502,
    "Exceeded maximum tool execution rounds.",
    "AI_TOOL_LOOP_LIMIT"
  );
}

async function createResponseStream({
  instructions,
  input,
  tools,
  executeTool,
  context,
  signal,
}) {
  const client = getOpenAIClient();
  const model = ensureModelConfigured();

  try {
    if (env.openaiBaseUrl) {
      return streamWithChatCompletions({
        client,
        model,
        instructions,
        input,
        tools,
        executeTool,
        context,
        signal,
      });
    }

    return streamWithResponsesApi({
      client,
      model,
      instructions,
      input,
      tools,
      executeTool,
      context,
      signal,
    });
  } catch (error) {
    throw normalizeOpenAIError(error);
  }
}

module.exports = {
  generateResponse,
  createResponseStream,
  normalizeOpenAIError,
  MAX_TOOL_ROUNDS,
};
