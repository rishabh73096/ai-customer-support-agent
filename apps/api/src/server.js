require("dotenv").config();

const app = require("./app");
const env = require("./config/env");
const { connectDB, closeDB } = require("./config/db");
const logger = require("./utils/logger");

let server = null;
let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info("Graceful shutdown initiated", { signal });

  const forceTimer = setTimeout(() => {
    logger.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10000);
  forceTimer.unref();

  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await closeDB();
    logger.info("Shutdown complete");
    process.exit(0);
  } catch (err) {
    logger.error("Error during shutdown", { error: err?.message });
    process.exit(1);
  }
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled promise rejection", {
    error: reason instanceof Error ? reason.message : String(reason),
  });
});

process.on("uncaughtException", (err) => {
  logger.error("Uncaught exception", { error: err?.message });
  shutdown("uncaughtException");
});

async function startServer() {
  env.validateStartupEnv({ strict: env.nodeEnv === "production" });
  await connectDB();

  server = app.listen(env.port, () => {
    logger.info("API server listening", {
      port: env.port,
      nodeEnv: env.nodeEnv,
    });
  });
}

startServer().catch((err) => {
  logger.error("Server startup failed", { error: err?.message });
  process.exit(1);
});
