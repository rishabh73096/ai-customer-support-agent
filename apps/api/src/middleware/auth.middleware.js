const jwt = require("jsonwebtoken");
const env = require("../config/env");
const { isDatabaseConnected } = require("../config/db");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");

function normalizeRole(role) {
  return role === "user" || !role ? "customer" : role;
}

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(
      new ApiError(401, "Authentication required.", "UNAUTHORIZED")
    );
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(
      new ApiError(401, "Authentication token is missing.", "UNAUTHORIZED")
    );
  }

  if (!env.jwtAccessSecret) {
    return next(
      new ApiError(
        500,
        "Authentication is not configured on the server.",
        "AUTH_CONFIGURATION_ERROR"
      )
    );
  }

  try {
    const payload = jwt.verify(token, env.jwtAccessSecret);
    if (payload?.type !== "access" || !payload?.sub) {
      return next(
        new ApiError(401, "Invalid access token.", "INVALID_TOKEN")
      );
    }

    req.user = {
      id: payload.sub,
      email: payload.email,
      role: normalizeRole(payload.role),
    };
    return next();
  } catch (err) {
    const message =
      err?.name === "TokenExpiredError"
        ? "Access token has expired."
        : "Invalid access token.";
    const code =
      err?.name === "TokenExpiredError" ? "TOKEN_EXPIRED" : "INVALID_TOKEN";
    return next(new ApiError(401, message, code));
  }
}

/**
 * Server-side RBAC check: always verifies current role and active status from MongoDB
 * rather than trusting stale JWT claims or frontend headers.
 */
function requireRoles(...allowedRoles) {
  return async (req, res, next) => {
    if (!req.user?.id) {
      return next(new ApiError(401, "Authentication required.", "UNAUTHORIZED"));
    }
    if (!isDatabaseConnected()) {
      return next(
        new ApiError(
          503,
          "Database service is currently unavailable.",
          "DATABASE_UNAVAILABLE"
        )
      );
    }

    try {
      const dbUser = await User.findById(req.user.id)
        .select("role isActive name email")
        .lean();

      if (!dbUser) {
        return next(new ApiError(401, "User account not found.", "UNAUTHORIZED"));
      }
      if (dbUser.isActive === false) {
        return next(
          new ApiError(
            403,
            "Your account has been deactivated.",
            "ACCOUNT_DEACTIVATED"
          )
        );
      }

      const effectiveRole = normalizeRole(dbUser.role);
      req.user.role = effectiveRole;
      req.user.name = dbUser.name;

      if (!allowedRoles.includes(effectiveRole)) {
        return next(
          new ApiError(
            403,
            "You do not have permission to access this resource.",
            "FORBIDDEN"
          )
        );
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = {
  authenticate,
  requireRoles,
  normalizeRole,
};
