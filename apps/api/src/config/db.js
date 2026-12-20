const mongoose = require("mongoose");
const env = require("./env");
const logger = require("../utils/logger");

let connectionPromise = null;
let listenersAttached = false;

function isValidMongoUri(uri) {
  return (
    typeof uri === "string" &&
    (uri.startsWith("mongodb://") || uri.startsWith("mongodb+srv://"))
  );
}

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on("disconnected", () => {
    logger.warn("MongoDB disconnected");
  });

  mongoose.connection.on("reconnected", () => {
    logger.info("MongoDB reconnected");
  });

  mongoose.connection.on("error", (err) => {
    logger.error("MongoDB connection error", { error: err?.message });
  });
}

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!isValidMongoUri(env.mongodbUri)) {
    logger.warn(
      "MONGODB_URI is missing or invalid. Database features will be unavailable until configured."
    );
    return null;
  }

  attachConnectionListeners();

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(env.mongodbUri, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        maxPoolSize: 20,
        minPoolSize: 2,
      })
      .then((conn) => {
        logger.info("MongoDB connected", { host: conn.connection.host });
        return conn.connection;
      })
      .catch((error) => {
        connectionPromise = null;
        logger.error("MongoDB connection failed", { error: error.message });
        return null;
      });
  }

  return connectionPromise;
}

async function closeDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = {
  connectDB,
  closeDB,
  isDatabaseConnected,
};
