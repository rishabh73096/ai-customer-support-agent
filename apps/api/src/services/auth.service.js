const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const { isDatabaseConnected } = require("../config/db");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const ApiError = require("../utils/ApiError");

const BCRYPT_ROUNDS = 10;
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function assertAuthReady() {
  if (!isDatabaseConnected()) {
    throw new ApiError(
      503,
      "Database service is currently unavailable.",
      "DATABASE_UNAVAILABLE"
    );
  }
  if (!env.jwtAccessSecret || !env.jwtRefreshSecret) {
    throw new ApiError(
      500,
      "Authentication secrets are not configured on the server.",
      "AUTH_CONFIGURATION_ERROR"
    );
  }
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function normalizeRole(role) {
  return role === "user" || !role ? "customer" : role;
}

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: normalizeRole(user.role),
    isActive: user.isActive !== false,
    createdAt: user.createdAt,
  };
}

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: normalizeRole(user.role),
      type: "access",
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );
}

function signRefreshToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      jti: crypto.randomUUID(),
      type: "refresh",
    },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
}

async function issueSession(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  await RefreshToken.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  });

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  };
}

async function register({ name, email, password }) {
  assertAuthReady();

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new ApiError(
      409,
      "An account with this email already exists.",
      "EMAIL_ALREADY_EXISTS"
    );
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: "customer",
    isActive: true,
  });

  return issueSession(user);
}

async function login({ email, password }) {
  assertAuthReady();

  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select(
    "+passwordHash"
  );

  if (!user) {
    throw new ApiError(
      401,
      "Invalid email or password.",
      "INVALID_CREDENTIALS"
    );
  }

  if (user.isActive === false) {
    throw new ApiError(
      403,
      "Your account has been deactivated. Please contact support.",
      "ACCOUNT_DEACTIVATED"
    );
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    throw new ApiError(
      401,
      "Invalid email or password.",
      "INVALID_CREDENTIALS"
    );
  }

  return issueSession(user);
}

async function refreshSession(rawRefreshToken) {
  assertAuthReady();

  if (!rawRefreshToken) {
    throw new ApiError(401, "Refresh token is missing.", "UNAUTHORIZED");
  }

  let payload;
  try {
    payload = jwt.verify(rawRefreshToken, env.jwtRefreshSecret);
  } catch {
    throw new ApiError(
      401,
      "Invalid or expired refresh token.",
      "INVALID_REFRESH_TOKEN"
    );
  }

  if (payload?.type !== "refresh" || !payload?.sub) {
    throw new ApiError(401, "Invalid refresh token.", "INVALID_REFRESH_TOKEN");
  }

  const tokenHash = hashToken(rawRefreshToken);
  const stored = await RefreshToken.findOneAndDelete({ tokenHash }).lean();
  if (!stored) {
    throw new ApiError(
      401,
      "Refresh token has been revoked or already used.",
      "REFRESH_TOKEN_REVOKED"
    );
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new ApiError(401, "User account no longer exists.", "UNAUTHORIZED");
  }
  if (user.isActive === false) {
    throw new ApiError(
      403,
      "Your account has been deactivated.",
      "ACCOUNT_DEACTIVATED"
    );
  }

  return issueSession(user);
}

async function logout(rawRefreshToken) {
  if (!rawRefreshToken || !isDatabaseConnected()) return;
  await RefreshToken.deleteOne({ tokenHash: hashToken(rawRefreshToken) }).catch(
    () => {}
  );
}

async function getCurrentUser(userId) {
  assertAuthReady();
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new ApiError(404, "User not found.", "USER_NOT_FOUND");
  }
  return sanitizeUser(user);
}

module.exports = {
  register,
  login,
  refreshSession,
  logout,
  getCurrentUser,
  sanitizeUser,
};
