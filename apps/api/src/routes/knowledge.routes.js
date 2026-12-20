const express = require("express");
const knowledgeController = require("../controllers/knowledge.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { apiRateLimiter } = require("../middleware/rateLimiter");
const { handleDocumentUpload } = require("../middleware/upload");
const { validateObjectId } = require("../middleware/validate");

const router = express.Router();

router.use(authenticate);
router.use(apiRateLimiter);

router.post("/documents", handleDocumentUpload, knowledgeController.uploadDocument);
router.get("/documents", knowledgeController.listDocuments);
router.get(
  "/documents/:id",
  validateObjectId("id"),
  knowledgeController.getDocumentById
);
router.delete(
  "/documents/:id",
  validateObjectId("id"),
  knowledgeController.deleteDocument
);

module.exports = router;
