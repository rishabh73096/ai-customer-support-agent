const chatService = require("../services/ai/chat.service");

async function postMessage(req, res, next) {
  try {
    const data = await chatService.sendMessage({
      ...req.validatedBody,
      userId: req.user.id,
    });
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

function writeSseEvent(res, eventName, payload) {
  if (res.writableEnded) return;
  res.write(`event: ${eventName}\n`);
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

async function streamMessage(req, res) {
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  const abortController = new AbortController();

  res.on("close", () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  try {
    await chatService.streamMessage({
      ...req.validatedBody,
      userId: req.user.id,
      signal: abortController.signal,
      onStart: (data) => writeSseEvent(res, "start", data),
      onDelta: (text) => writeSseEvent(res, "delta", { text }),
      onComplete: (data) => writeSseEvent(res, "done", data),
    });
  } catch (error) {
    if (!abortController.signal.aborted) {
      writeSseEvent(res, "error", {
        code: error?.code || "STREAM_ERROR",
        message: error?.message || "Failed to stream response.",
      });
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
}

module.exports = {
  postMessage,
  streamMessage,
};
