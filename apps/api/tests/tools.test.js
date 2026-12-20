const test = require("node:test");
const assert = require("node:assert/strict");

const env = require("../src/config/env");
const openaiConfig = require("../src/config/openai");
const openaiService = require("../src/services/ai/openai.service");
const { TOOL_DEFINITIONS } = require("../src/modules/tools/tool.definitions");
const { executeToolCall } = require("../src/modules/tools/tool.executor");
const SupportTicket = require("../src/models/SupportTicket");
const Conversation = require("../src/models/Conversation");
const { createSupportTicket } = require("../src/modules/tools/handlers/ticket.handler");

test("1. Normal message without tool calls (Responses API)", async () => {
  const prevBaseUrl = env.openaiBaseUrl;
  const prevModel = env.openaiModel;
  env.openaiBaseUrl = "";
  env.openaiModel = "gpt-4o-mini";

  const fakeClient = {
    responses: {
      create: async () => ({
        id: "resp_1",
        output: [
          {
            type: "message",
            role: "assistant",
            content: [{ type: "output_text", text: "Hello! How can I help you?" }],
          },
        ],
        output_text: "Hello! How can I help you?",
      }),
    },
  };

  const origGetClient = openaiConfig.getOpenAIClient;
  openaiConfig.getOpenAIClient = () => fakeClient;

  // Re-require openai.service or patch via module cache? openai.service destructures getOpenAIClient.
  // So let's test via require cache replacement cleanly:
  delete require.cache[require.resolve("../src/services/ai/openai.service")];
  const freshOpenaiService = require("../src/services/ai/openai.service");

  try {
    const result = await freshOpenaiService.generateResponse({
      instructions: "Be helpful.",
      input: [{ role: "user", content: "Hi" }],
      tools: TOOL_DEFINITIONS,
      executeTool: executeToolCall,
    });
    assert.equal(result.text, "Hello! How can I help you?");
    assert.deepEqual(result.toolRecords, []);
  } finally {
    openaiConfig.getOpenAIClient = origGetClient;
    env.openaiBaseUrl = prevBaseUrl;
    env.openaiModel = prevModel;
    delete require.cache[require.resolve("../src/services/ai/openai.service")];
  }
});

test("2. getOrderStatus tool executes for valid and not-found order IDs", async () => {
  const found = await executeToolCall({
    name: "getOrderStatus",
    rawArguments: JSON.stringify({ orderId: "#ord-4821" }),
    callId: "call_ord_1",
  });
  assert.equal(found.ok, true);
  const foundData = JSON.parse(found.output);
  assert.equal(foundData.orderId, "ORD-4821");
  assert.equal(foundData.status, "In Transit");
  assert.equal(foundData.trackingNumber, "TRK-9928410-EXP");

  const missing = await executeToolCall({
    name: "getOrderStatus",
    rawArguments: JSON.stringify({ orderId: "ORD-0000" }),
    callId: "call_ord_2",
  });
  assert.equal(missing.ok, true);
  const missingData = JSON.parse(missing.output);
  assert.equal(missingData.status, "Not Found");
});

test("3. getRefundPolicy tool returns policy without inventing approval", async () => {
  const res = await executeToolCall({
    name: "getRefundPolicy",
    rawArguments: JSON.stringify({ orderId: "ORD-4821" }),
    callId: "call_ref_1",
  });
  assert.equal(res.ok, true);
  const data = JSON.parse(res.output);
  assert.equal(data.orderId, "ORD-4821");
  assert.ok(data.refundWindow.includes("30 days"));
  assert.ok(data.policyDetails.includes("not approved automatically"));
});

test("4. createSupportTicket validates, persists, and is idempotent on callId", async () => {
  const store = [];
  const origFindOne = SupportTicket.findOne;
  const origCreate = SupportTicket.create;

  const origConvFindOne = Conversation.findOne;
  Conversation.findOne = () => ({ select: () => ({ lean: async () => ({ _id: "676500000000000000000001" }) }) });
  SupportTicket.findOne = (query) => ({
    lean: async () => store.find((t) => t.toolCallId === query.toolCallId) || null,
  });
  SupportTicket.create = async (doc) => {
    const saved = { ...doc, createdAt: new Date("2026-12-20T00:00:00Z") };
    store.push(saved);
    return saved;
  };

  try {
    const first = await executeToolCall({
      name: "createSupportTicket",
      rawArguments: JSON.stringify({
        subject: "Damaged item",
        description: "Package arrived with a cracked screen.",
        priority: "high",
      }),
      callId: "call_tkt_1",
      context: {
        userId: "6765000000000000000000aa",
        conversationId: "676500000000000000000001",
      },
    });
    assert.equal(first.ok, true);
    const t1 = JSON.parse(first.output);
    assert.ok(t1.ticketId.startsWith("TKT-"));
    assert.equal(t1.status, "open");
    assert.equal(store.length, 1);

    // Retry same callId -> idempotent, does not create duplicate
    const retry = await createSupportTicket(
      {
        subject: "Damaged item",
        description: "Package arrived with a cracked screen.",
        priority: "high",
      },
      {
        userId: "6765000000000000000000aa",
        conversationId: "676500000000000000000001",
        callId: "call_tkt_1",
      }
    );
    assert.equal(retry.ticketId, t1.ticketId);
    assert.equal(store.length, 1);
  } finally {
    Conversation.findOne = origConvFindOne;
    SupportTicket.findOne = origFindOne;
    SupportTicket.create = origCreate;
  }
});

test("5. Invalid tool arguments are rejected safely", async () => {
  const malformed = await executeToolCall({
    name: "getOrderStatus",
    rawArguments: "{bad json",
    callId: "call_bad_1",
  });
  assert.equal(malformed.ok, false);
  assert.equal(JSON.parse(malformed.output).code, "INVALID_TOOL_ARGUMENTS");

  const badEnum = await executeToolCall({
    name: "createSupportTicket",
    rawArguments: JSON.stringify({
      subject: "Help",
      description: "Need urgent help now",
      priority: "urgent",
    }),
    callId: "call_bad_2",
  });
  assert.equal(badEnum.ok, false);
  assert.equal(JSON.parse(badEnum.output).code, "INVALID_TOOL_ARGUMENTS");
});

test("6. Unknown tool name is rejected safely", async () => {
  const res = await executeToolCall({
    name: "runShellCommand",
    rawArguments: JSON.stringify({ cmd: "rm -rf /" }),
    callId: "call_unk_1",
  });
  assert.equal(res.ok, false);
  assert.equal(JSON.parse(res.output).code, "UNKNOWN_TOOL");
});

test("7. Tool execution failure returns structured error without stack traces", async () => {
  const origFindOne = SupportTicket.findOne;
  const origCreate = SupportTicket.create;

  SupportTicket.findOne = () => ({ lean: async () => null });
  SupportTicket.create = async () => {
    throw new Error("E11000 duplicate key secret stack");
  };

  try {
    const res = await executeToolCall({
      name: "createSupportTicket",
      rawArguments: JSON.stringify({
        subject: "Billing issue",
        description: "Charged twice for subscription.",
        priority: "medium",
      }),
      callId: "call_err_1",
      context: { userId: "6765000000000000000000aa" },
    });
    assert.equal(res.ok, false);
    const parsed = JSON.parse(res.output);
    assert.equal(parsed.code, "TOOL_EXECUTION_ERROR");
    assert.ok(!parsed.message.includes("E11000"));
  } finally {
    SupportTicket.findOne = origFindOne;
    SupportTicket.create = origCreate;
  }
});

test("8. OpenAI API failure normalization", () => {
  const quotaErr = openaiService.normalizeOpenAIError({
    code: "insufficient_quota",
    message: "No credits",
  });
  assert.equal(quotaErr.statusCode, 503);
  assert.equal(quotaErr.code, "AI_QUOTA_EXCEEDED");

  const authErr = openaiService.normalizeOpenAIError({ status: 401 });
  assert.equal(authErr.statusCode, 502);
  assert.equal(authErr.code, "AI_AUTH_ERROR");
});

test("9 & 10. Sequential tool calls + streaming response after tool call (Responses API)", async () => {
  const prevBaseUrl = env.openaiBaseUrl;
  const prevModel = env.openaiModel;
  env.openaiBaseUrl = "";
  env.openaiModel = "gpt-4o-mini";

  let round = 0;
  const seenInputs = [];
  const fakeClient = {
    responses: {
      create: async (params) => {
        round++;
        seenInputs.push(params.input);

        if (round === 1) {
          async function* streamRound1() {
            yield {
              type: "response.output_item.done",
              item: {
                type: "function_call",
                call_id: "call_seq_1",
                name: "getOrderStatus",
                arguments: JSON.stringify({ orderId: "ORD-4821" }),
              },
            };
            yield { type: "response.completed", response: { output: [] } };
          }
          return streamRound1();
        }

        if (round === 2) {
          async function* streamRound2() {
            yield {
              type: "response.output_item.done",
              item: {
                type: "function_call",
                call_id: "call_seq_2",
                name: "getRefundPolicy",
                arguments: JSON.stringify({ orderId: "ORD-4821" }),
              },
            };
            yield { type: "response.completed", response: { output: [] } };
          }
          return streamRound2();
        }

        async function* streamRound3() {
          yield { type: "response.output_text.delta", delta: "Order ORD-4821 " };
          yield { type: "response.output_text.delta", delta: "is In Transit." };
          yield { type: "response.completed", response: { output: [] } };
        }
        return streamRound3();
      },
    },
  };

  const origGetClient = openaiConfig.getOpenAIClient;
  openaiConfig.getOpenAIClient = () => fakeClient;
  delete require.cache[require.resolve("../src/services/ai/openai.service")];
  const freshOpenaiService = require("../src/services/ai/openai.service");

  try {
    const stream = await freshOpenaiService.createResponseStream({
      instructions: "Be helpful.",
      input: [{ role: "user", content: "Status and refund policy for ORD-4821?" }],
      tools: TOOL_DEFINITIONS,
      executeTool: executeToolCall,
    });

    let text = "";
    let completedEvent = null;
    for await (const ev of stream) {
      if (ev.type === "response.output_text.delta") text += ev.delta;
      if (ev.type === "response.completed") completedEvent = ev;
    }

    assert.equal(round, 3);
    assert.equal(text, "Order ORD-4821 is In Transit.");
    assert.equal(completedEvent.toolRecords.length, 2);
    assert.equal(completedEvent.toolRecords[0].name, "getOrderStatus");
    assert.equal(completedEvent.toolRecords[1].name, "getRefundPolicy");
    assert.ok(
      seenInputs[1].some(
        (item) => item.type === "function_call_output" && item.call_id === "call_seq_1"
      )
    );
  } finally {
    openaiConfig.getOpenAIClient = origGetClient;
    env.openaiBaseUrl = prevBaseUrl;
    env.openaiModel = prevModel;
    delete require.cache[require.resolve("../src/services/ai/openai.service")];
  }
});

test("11. Client cancels a streaming request via AbortController", async () => {
  const prevBaseUrl = env.openaiBaseUrl;
  const prevModel = env.openaiModel;
  env.openaiBaseUrl = "";
  env.openaiModel = "gpt-4o-mini";

  const abortController = new AbortController();
  const fakeClient = {
    responses: {
      create: async () => {
        async function* slowStream() {
          yield { type: "response.output_text.delta", delta: "Partial " };
          abortController.abort();
          yield { type: "response.output_text.delta", delta: "Ignored" };
          yield { type: "response.completed", response: { output: [] } };
        }
        return slowStream();
      },
    },
  };

  const origGetClient = openaiConfig.getOpenAIClient;
  openaiConfig.getOpenAIClient = () => fakeClient;
  delete require.cache[require.resolve("../src/services/ai/openai.service")];
  const freshOpenaiService = require("../src/services/ai/openai.service");

  try {
    const stream = await freshOpenaiService.createResponseStream({
      instructions: "Be helpful.",
      input: [{ role: "user", content: "Hello" }],
      tools: TOOL_DEFINITIONS,
      executeTool: executeToolCall,
      signal: abortController.signal,
    });

    let text = "";
    let completed = false;
    for await (const ev of stream) {
      if (ev.type === "response.output_text.delta") text += ev.delta;
      if (ev.type === "response.completed") completed = true;
    }

    assert.equal(text, "Partial ");
    assert.equal(completed, false);
  } finally {
    openaiConfig.getOpenAIClient = origGetClient;
    env.openaiBaseUrl = prevBaseUrl;
    env.openaiModel = prevModel;
    delete require.cache[require.resolve("../src/services/ai/openai.service")];
  }
});

test("12. Infinite tool loop is prevented by MAX_TOOL_ROUNDS", async () => {
  const prevBaseUrl = env.openaiBaseUrl;
  const prevModel = env.openaiModel;
  env.openaiBaseUrl = "";
  env.openaiModel = "gpt-4o-mini";

  const fakeClient = {
    responses: {
      create: async () => ({
        output: [
          {
            type: "function_call",
            call_id: `call_loop_${Math.random()}`,
            name: "getOrderStatus",
            arguments: JSON.stringify({ orderId: "ORD-4821" }),
          },
        ],
      }),
    },
  };

  const origGetClient = openaiConfig.getOpenAIClient;
  openaiConfig.getOpenAIClient = () => fakeClient;
  delete require.cache[require.resolve("../src/services/ai/openai.service")];
  const freshOpenaiService = require("../src/services/ai/openai.service");

  try {
    await assert.rejects(
      () =>
        freshOpenaiService.generateResponse({
          instructions: "Be helpful.",
          input: [{ role: "user", content: "Loop" }],
          tools: TOOL_DEFINITIONS,
          executeTool: executeToolCall,
        }),
      (err) => err.code === "AI_TOOL_LOOP_LIMIT"
    );
  } finally {
    openaiConfig.getOpenAIClient = origGetClient;
    env.openaiBaseUrl = prevBaseUrl;
    env.openaiModel = prevModel;
    delete require.cache[require.resolve("../src/services/ai/openai.service")];
  }
});
