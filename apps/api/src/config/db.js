const mongoose = require("mongoose");
const env = require("./env");

let connectionPromise = null;

function isValidMongoUri(uri) {
  return (
    typeof uri === "string" &&
    (uri.startsWith("mongodb://") || uri.startsWith("mongodb+srv://"))
  );
}

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!isValidMongoUri(env.mongodbUri)) {
    console.warn(
      "MONGODB_URI is missing or invalid. Database features will be unavailable until configured."
    );
    return null;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(env.mongodbUri, {
        serverSelectionTimeoutMS: 5000,
      })
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host}`);
        return conn.connection;
      })
      .catch((error) => {
        connectionPromise = null;
        console.error(`MongoDB connection failed: ${error.message}`);
        return null;
      });
  }

  return connectionPromise;
}

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = {
  connectDB,
  isDatabaseConnected,
};
