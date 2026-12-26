const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const env = require("./config/env");
const { isDatabaseConnected } = require("./config/db");
const authRoutes = require("./routes/auth.routes");
const chatRoutes = require("./routes/chat.routes");
const conversationRoutes = require("./routes/conversation.routes");
const knowledgeRoutes = require("./routes/knowledge.routes");
const adminRoutes = require("./routes/admin.routes");
const widgetRoutes = require("./routes/widget.routes");
const workspaceRoutes = require("./routes/workspace.routes");
// Stripe/Razorpay webhook route commented out while QR/UPI payment is active
// const billingWebhookRoutes = require("./routes/billingWebhook.routes");
const { requestLogger } = require("./middleware/requestLogger");
const { sanitizeRequest } = require("./middleware/sanitize");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");
const ApiError = require("./utils/ApiError");

const app = express();

app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(
  "/api/widget",
  cors({
    origin: "*",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  }),
  express.json({ limit: "64kb" }),
  sanitizeRequest,
  widgetRoutes
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(
        new ApiError(403, "Origin not allowed by CORS.", "CORS_FORBIDDEN")
      );
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
  })
);
app.use(cookieParser());
// app.use("/api/billing", billingWebhookRoutes);
app.use(express.json({ limit: "64kb" }));
app.use(sanitizeRequest);
app.use(requestLogger);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Risho AI Support API is running",
    health: "/api/health",
  });
});

// Liveness endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "AI Support API is running",
    database: isDatabaseConnected() ? "connected" : "disconnected",
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

// Readiness endpoint (returns 503 if MongoDB is disconnected)
app.get("/api/ready", (req, res) => {
  const dbReady = isDatabaseConnected();
  if (!dbReady) {
    return res.status(503).json({
      success: false,
      ready: false,
      database: "disconnected",
    });
  }
  return res.status(200).json({
    success: true,
    ready: true,
    database: "connected",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/knowledge", knowledgeRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/workspace", workspaceRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
