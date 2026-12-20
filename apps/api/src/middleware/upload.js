const path = require("path");
const multer = require("multer");
const ApiError = require("../utils/ApiError");
const { detectFileType } = require("../services/rag/knowledge.service");

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const SPREADSHEET_EXTENSIONS = new Set([".xlsx", ".csv"]);
const SPREADSHEET_MIMES = new Set([
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "application/csv",
  "application/vnd.ms-excel",
]);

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

const spreadsheetUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!SPREADSHEET_EXTENSIONS.has(ext) && !SPREADSHEET_MIMES.has(file.mimetype)) {
      return cb(
        new ApiError(
          400,
          "Only Excel (.xlsx) and CSV (.csv) files are allowed.",
          "UNSUPPORTED_FILE_TYPE"
        )
      );
    }
    return cb(null, true);
  },
});

function handleSpreadsheetUpload(req, res, next) {
  spreadsheetUpload.single("file")(req, res, (err) => {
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
  handleSpreadsheetUpload,
  MAX_UPLOAD_BYTES,
};
