const fs = require("fs/promises");
const path = require("path");
const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");
const env = require("../../config/env");
const ApiError = require("../../utils/ApiError");
const logger = require("../../utils/logger");

const LOCAL_UPLOADS_DIR = path.resolve(__dirname, "../../../uploads/knowledge");

let s3ClientInstance = null;

function isObjectStorageProvider() {
  return env.storageProvider === "s3" || env.storageProvider === "r2";
}

function getS3Client() {
  if (
    !env.s3Bucket ||
    !env.s3AccessKeyId ||
    !env.s3SecretAccessKey
  ) {
    throw new ApiError(
      500,
      "Object storage is not configured (missing S3_BUCKET, S3_ACCESS_KEY_ID, or S3_SECRET_ACCESS_KEY).",
      "STORAGE_NOT_CONFIGURED"
    );
  }

  if (!s3ClientInstance) {
    s3ClientInstance = new S3Client({
      region: env.s3Region || "auto",
      ...(env.s3Endpoint ? { endpoint: env.s3Endpoint } : {}),
      ...(env.s3ForcePathStyle ? { forcePathStyle: true } : {}),
      credentials: {
        accessKeyId: env.s3AccessKeyId,
        secretAccessKey: env.s3SecretAccessKey,
      },
    });
  }

  return s3ClientInstance;
}

function resolveSafeLocalPath(fileKey) {
  const safeName = path.basename(String(fileKey || ""));
  if (!safeName || safeName === "." || safeName === "..") {
    throw new ApiError(400, "Invalid storage file key.", "INVALID_STORAGE_KEY");
  }
  return path.resolve(LOCAL_UPLOADS_DIR, safeName);
}

function resolveSafeObjectKey(fileKey) {
  const safeName = path.basename(String(fileKey || ""));
  if (!safeName || safeName === "." || safeName === "..") {
    throw new ApiError(400, "Invalid storage file key.", "INVALID_STORAGE_KEY");
  }
  const cleanPrefix = String(env.s3Prefix || "")
    .replace(/^\/+/, "")
    .replace(/\/+$/, "");
  return cleanPrefix ? `${cleanPrefix}/${safeName}` : safeName;
}

async function streamToBuffer(body) {
  if (!body) return Buffer.alloc(0);
  if (Buffer.isBuffer(body)) return body;
  if (typeof body.transformToByteArray === "function") {
    return Buffer.from(await body.transformToByteArray());
  }
  const chunks = [];
  for await (const chunk of body) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function saveFile(
  fileKey,
  buffer,
  { contentType = "application/octet-stream" } = {}
) {
  if (isObjectStorageProvider()) {
    const client = getS3Client();
    const objectKey = resolveSafeObjectKey(fileKey);
    try {
      await client.send(
        new PutObjectCommand({
          Bucket: env.s3Bucket,
          Key: objectKey,
          Body: buffer,
          ContentType: contentType || "application/octet-stream",
        })
      );
      return path.basename(objectKey);
    } catch (err) {
      if (err instanceof ApiError) throw err;
      logger.error("Object storage upload failed", {
        provider: env.storageProvider,
        objectKey,
        error: err?.message,
      });
      throw new ApiError(
        502,
        "Failed to upload file to object storage.",
        "STORAGE_UPLOAD_FAILED"
      );
    }
  }

  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  const targetPath = resolveSafeLocalPath(fileKey);
  await fs.writeFile(targetPath, buffer);
  return path.basename(targetPath);
}

async function readFile(fileKey) {
  if (isObjectStorageProvider()) {
    const client = getS3Client();
    const objectKey = resolveSafeObjectKey(fileKey);
    try {
      const response = await client.send(
        new GetObjectCommand({
          Bucket: env.s3Bucket,
          Key: objectKey,
        })
      );
      return await streamToBuffer(response.Body);
    } catch (err) {
      if (err instanceof ApiError) throw err;
      logger.error("Object storage read failed", {
        provider: env.storageProvider,
        objectKey,
        error: err?.message,
      });
      throw new ApiError(
        502,
        "Failed to read file from object storage.",
        "STORAGE_READ_FAILED"
      );
    }
  }

  const targetPath = resolveSafeLocalPath(fileKey);
  return fs.readFile(targetPath);
}

async function deleteFile(fileKey) {
  if (!fileKey) return;

  if (isObjectStorageProvider()) {
    const client = getS3Client();
    const objectKey = resolveSafeObjectKey(fileKey);
    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket: env.s3Bucket,
          Key: objectKey,
        })
      );
    } catch (err) {
      logger.warn("Object storage delete failed", {
        provider: env.storageProvider,
        objectKey,
        error: err?.message,
      });
    }
    return;
  }

  const targetPath = resolveSafeLocalPath(fileKey);
  await fs.unlink(targetPath).catch(() => {});
}

function resetStorageClient() {
  s3ClientInstance = null;
}

module.exports = {
  saveFile,
  readFile,
  deleteFile,
  resetStorageClient,
  resolveSafeObjectKey,
  LOCAL_UPLOADS_DIR,
};
