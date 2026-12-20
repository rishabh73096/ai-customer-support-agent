const knowledgeService = require("../services/rag/knowledge.service");
const ApiError = require("../utils/ApiError");

async function uploadDocument(req, res, next) {
  try {
    if (!req.file) {
      throw new ApiError(400, "Please attach a document file.", "FILE_REQUIRED");
    }

    const data = await knowledgeService.ingestDocument({
      userId: req.user.id,
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
    });

    return res.status(201).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

async function listDocuments(req, res, next) {
  try {
    const data = await knowledgeService.listDocuments(req.user.id);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

async function getDocumentById(req, res, next) {
  try {
    const data = await knowledgeService.getDocumentById(
      req.params.id,
      req.user.id
    );
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteDocument(req, res, next) {
  try {
    const data = await knowledgeService.deleteDocument(
      req.params.id,
      req.user.id
    );
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  uploadDocument,
  listDocuments,
  getDocumentById,
  deleteDocument,
};
