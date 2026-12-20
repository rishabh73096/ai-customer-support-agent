const env = require("../config/env");
const authService = require("../services/auth.service");

const REFRESH_COOKIE_NAME = "risho_refresh_token";
const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.nodeEnv === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: REFRESH_COOKIE_MAX_AGE_MS,
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.nodeEnv === "production",
    sameSite: "lax",
    path: "/api/auth",
  });
}

async function register(req, res, next) {
  try {
    const { user, accessToken, refreshToken } = await authService.register(
      req.validatedBody
    );
    setRefreshCookie(res, refreshToken);
    return res.status(201).json({
      success: true,
      data: { user, accessToken },
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { user, accessToken, refreshToken } = await authService.login(
      req.validatedBody
    );
    setRefreshCookie(res, refreshToken);
    return res.status(200).json({
      success: true,
      data: { user, accessToken },
    });
  } catch (error) {
    return next(error);
  }
}

async function refresh(req, res, next) {
  try {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
    const { user, accessToken, refreshToken } =
      await authService.refreshSession(rawToken);
    setRefreshCookie(res, refreshToken);
    return res.status(200).json({
      success: true,
      data: { user, accessToken },
    });
  } catch (error) {
    clearRefreshCookie(res);
    return next(error);
  }
}

async function logout(req, res, next) {
  try {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
    await authService.logout(rawToken);
    clearRefreshCookie(res);
    return res.status(200).json({
      success: true,
      data: { message: "Logged out successfully." },
    });
  } catch (error) {
    return next(error);
  }
}

async function me(req, res, next) {
  try {
    const user = await authService.getCurrentUser(req.user.id);
    return res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  me,
  REFRESH_COOKIE_NAME,
};
