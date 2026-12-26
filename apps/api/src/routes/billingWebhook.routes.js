const express = require("express");
const workspaceController = require("../controllers/workspace.controller");

const router = express.Router();

router.post(
  "/webhook",
  express.raw({ type: "application/json", limit: "256kb" }),
  workspaceController.handleWebhook
);

module.exports = router;
