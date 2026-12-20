const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const env = require("./config/env");
const { isDatabaseConnected } = require("./config/db");
const chatRoutes = require("./routes/chat.routes");
const conversationRoutes = require("./routes/conversation.routes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);
app.use(express.json({ limit: "64kb" }));

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "AI Support API is running",
    database: isDatabaseConnected() ? "connected" : "disconnected",
  });
});

app.use("/api/chat", chatRoutes);
app.use("/api/conversations", conversationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
