const multer = require("multer");
const ApiError = require("../utils/ApiError");
const { detectFileType } = require("../services/rag/knowledge.service");

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const fileType = detectFileType(file.originalname, file.mimetype);
    if (!fileType) {
      return cb(
        new ApiError(
          400,
          "Only PDF, TXT, and Markdown (.md) files are allowed.",
          "UNSUPPORTED_FILE_TYPE"
        )
      );
    }
    return cb(null, true);
  },
});

function handleDocumentUpload(req, res, next) {
  upload.single("file")(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return next(
          new ApiError(400, "File size must not exceed 5 MB.", "FILE_TOO_LARGE")
        );
      }
      return next(new ApiError(400, err.message, "UPLOAD_ERROR"));
    }
    return next(err);
  });
}

module.exports = {
  handleDocumentUpload,
  MAX_UPLOAD_BYTES,
};
