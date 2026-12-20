const fs = require("fs/promises");
const path = require("path");
const env = require("../../config/env");
const ApiError = require("../../utils/ApiError");

const LOCAL_UPLOADS_DIR = path.resolve(__dirname, "../../../uploads/knowledge");

function resolveSafeLocalPath(fileKey) {
  const safeName = path.basename(String(fileKey || ""));
  if (!safeName || safeName === "." || safeName === "..") {
    throw new ApiError(400, "Invalid storage file key.", "INVALID_STORAGE_KEY");
  }
  return path.resolve(LOCAL_UPLOADS_DIR, safeName);
}

async function saveFile(fileKey, buffer) {
  if (env.storageProvider === "s3") {
    throw new ApiError(
      501,
      "S3 storage provider requires configuring an S3 SDK adapter before use.",
      "STORAGE_NOT_CONFIGURED"
    );
  }

  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  const targetPath = resolveSafeLocalPath(fileKey);
  await fs.writeFile(targetPath, buffer);
  return path.basename(targetPath);
}

async function readFile(fileKey) {
  if (env.storageProvider === "s3") {
    throw new ApiError(
      501,
      "S3 storage provider requires configuring an S3 SDK adapter before use.",
      "STORAGE_NOT_CONFIGURED"
    );
  }

  const targetPath = resolveSafeLocalPath(fileKey);
  return fs.readFile(targetPath);
}

async function deleteFile(fileKey) {
  if (!fileKey || env.storageProvider === "s3") return;
  const targetPath = resolveSafeLocalPath(fileKey);
  await fs.unlink(targetPath).catch(() => {});
}

module.exports = {
  saveFile,
  readFile,
  deleteFile,
  LOCAL_UPLOADS_DIR,
};
