const { getRegisteredTool } = require("./tool.registry");
const { parseToolArguments } = require("./tool.validation");

/**
 * Validates and executes an explicitly registered tool safely.
 * Returns a predictable structured result and never throws raw stack traces to the model.
 */
async function executeToolCall({ name, rawArguments, callId, context = {} }) {
  const tool = getRegisteredTool(name);
  if (!tool) {
    return {
      ok: false,
      record: {
        callId: callId || "unknown",
        name: String(name || "unknown"),
        status: "failed",
        summary: `Rejected unknown tool: ${String(name || "unknown")}`,
      },
      output: JSON.stringify({
        error: true,
        code: "UNKNOWN_TOOL",
        message: `Tool "${String(name || "")}" is not registered.`,
      }),
    };
  }

  let parsedArgs;
  try {
    parsedArgs = parseToolArguments(rawArguments);
  } catch (err) {
    return {
      ok: false,
      record: {
        callId: callId || "unknown",
        name: tool.name,
        status: "failed",
        summary: err.message,
      },
      output: JSON.stringify({
        error: true,
        code: "INVALID_TOOL_ARGUMENTS",
        message: err.message,
      }),
    };
  }

  const validation = tool.schema.safeParse(parsedArgs);
  if (!validation.success) {
    const reason = validation.error.issues[0]?.message || "Invalid tool arguments.";
    return {
      ok: false,
      record: {
        callId: callId || "unknown",
        name: tool.name,
        status: "failed",
        summary: reason,
      },
      output: JSON.stringify({
        error: true,
        code: "INVALID_TOOL_ARGUMENTS",
        message: reason,
      }),
    };
  }

  try {
    const result = await tool.handler(validation.data, {
      ...context,
      callId,
    });

    return {
      ok: true,
      record: {
        callId: callId || "unknown",
        name: tool.name,
        status: "completed",
        summary: `Executed ${tool.name}`,
      },
      output: JSON.stringify(result),
    };
  } catch (err) {
    const safeMessage =
      err?.name === "ApiError"
        ? err.message
        : `Tool "${tool.name}" failed to execute.`;
    return {
      ok: false,
      record: {
        callId: callId || "unknown",
        name: tool.name,
        status: "failed",
        summary: safeMessage,
      },
      output: JSON.stringify({
        error: true,
        code: "TOOL_EXECUTION_ERROR",
        message: safeMessage,
      }),
    };
  }
}

module.exports = {
  executeToolCall,
};
