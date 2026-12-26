const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const { isDatabaseConnected } = require("../config/db");
const User = require("../models/User");
const Workspace = require("../models/Workspace");
const RefreshToken = require("../models/RefreshToken");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

const BCRYPT_ROUNDS = 10;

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

function signRefreshToken(user, familyId) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      jti: crypto.randomUUID(),
      familyId,
      type: "refresh",
    },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
}

async function issueSession(user, { familyId } = {}) {
  const activeFamilyId = familyId || crypto.randomUUID();
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user, activeFamilyId);

  await RefreshToken.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    familyId: activeFamilyId,
    usedAt: null,
    expiresAt: new Date(Date.now() + env.jwtRefreshTtlMs),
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

  // Activate any pending workspace seat invites for this email
  await Workspace.updateMany(
    { "members.email": normalizedEmail, "members.status": "pending" },
    {
      $set: {
        "members.$.userId": user._id,
        "members.$.status": "active",
        "members.$.joinedAt": new Date(),
      },
    }
  ).catch(() => {});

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
  const stored = await RefreshToken.findOneAndUpdate(
    { tokenHash, usedAt: null },
    { $set: { usedAt: new Date() } }
  ).lean();

  if (!stored) {
    // Detect refresh-token reuse and revoke the entire session family
    const existing = await RefreshToken.findOne({ tokenHash })
      .select("familyId usedAt")
      .lean();
    const familyToRevoke = existing?.familyId || payload.familyId;
    if (existing?.usedAt && familyToRevoke) {
      await RefreshToken.deleteMany({ familyId: familyToRevoke }).catch(() => {});
      logger.warn("Refresh token reuse detected; revoked session family", {
        userId: payload.sub,
        familyId: familyToRevoke,
      });
    }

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

  return issueSession(user, { familyId: stored.familyId || payload.familyId });
}

async function logout(rawRefreshToken) {
  if (!rawRefreshToken || !isDatabaseConnected()) return;
  const tokenHash = hashToken(rawRefreshToken);
  try {
    const payload = jwt.verify(rawRefreshToken, env.jwtRefreshSecret);
    if (payload?.familyId) {
      await RefreshToken.deleteMany({ familyId: payload.familyId }).catch(() => {});
      return;
    }
  } catch {
    // Fall back to deleting by tokenHash if expired/unverifiable
  }
  await RefreshToken.deleteOne({ tokenHash }).catch(() => {});
}

async function getCurrentUser(userId) {
  assertAuthReady();
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new ApiError(404, "User not found.", "USER_NOT_FOUND");
  }
  return sanitizeUser(user);
}

async function requestPasswordReset({ email }) {
  assertAuthReady();
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  if (user && user.isActive !== false) {
    const otp =
      env.passwordResetOtp ||
      String(crypto.randomInt(100000, 999999));
    user.resetOtpHash = hashToken(otp);
    user.resetOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
  }

  return {
    message:
      "If an active account exists for that email, a password reset OTP has been sent.",
  };
}

async function resetPassword({ email, otp, newPassword }) {
  assertAuthReady();
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select(
    "+resetOtpHash +resetOtpExpiresAt +passwordHash"
  );

  if (!user || user.isActive === false) {
    throw new ApiError(400, "Invalid or expired reset OTP.", "INVALID_RESET_OTP");
  }

  if (
    !user.resetOtpHash ||
    !user.resetOtpExpiresAt ||
    user.resetOtpExpiresAt.getTime() < Date.now()
  ) {
    throw new ApiError(400, "Invalid or expired reset OTP.", "INVALID_RESET_OTP");
  }

  const submittedHash = hashToken(String(otp).trim());
  if (submittedHash !== user.resetOtpHash) {
    throw new ApiError(400, "Invalid or expired reset OTP.", "INVALID_RESET_OTP");
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.resetOtpHash = null;
  user.resetOtpExpiresAt = null;
  await user.save();

  // Revoke all active refresh token sessions after password reset
  await RefreshToken.deleteMany({ userId: user._id }).catch(() => {});

  return {
    message: "Password has been reset successfully. You can now sign in.",
  };
}

module.exports = {
  register,
  login,
  refreshSession,
  logout,
  getCurrentUser,
  requestPasswordReset,
  resetPassword,
  sanitizeUser,
};
