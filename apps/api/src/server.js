require("dotenv").config();

const app = require("./app");
const env = require("./config/env");
const { connectDB } = require("./config/db");

async function startServer() {
  env.validateStartupEnv();
  await connectDB();

  app.listen(env.port, () => {
    console.log(`API running on port ${env.port}`);
  });
}

startServer();
