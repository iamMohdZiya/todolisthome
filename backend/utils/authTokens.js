const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const DEV_FALLBACK_ACCESS_SECRET = "pulsequeue_dev_access_secret_change_me";
const DEV_FALLBACK_REFRESH_SECRET = "pulsequeue_dev_refresh_secret_change_me";

function getAccessSecret() {
  return process.env.JWT_SECRET || DEV_FALLBACK_ACCESS_SECRET;
}

function getRefreshSecret() {
  return process.env.JWT_REFRESH_SECRET || DEV_FALLBACK_REFRESH_SECRET;
}

function getAccessExpiresIn() {
  return process.env.JWT_EXPIRES_IN || "15m";
}

function getRefreshExpiresIn() {
  return process.env.JWT_REFRESH_EXPIRES_IN || "7d";
}

function getRefreshDurationMs() {
  const days = Number(process.env.JWT_REFRESH_DAYS || 7);
  return days * 24 * 60 * 60 * 1000;
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function generateTokenId() {
  return crypto.randomUUID();
}

function signAccessToken({ userId, tokenId }) {
  return jwt.sign({ sub: String(userId), jti: tokenId, type: "access" }, getAccessSecret(), {
    expiresIn: getAccessExpiresIn(),
  });
}

function signRefreshToken({ userId, tokenId }) {
  return jwt.sign({ sub: String(userId), jti: tokenId, type: "refresh" }, getRefreshSecret(), {
    expiresIn: getRefreshExpiresIn(),
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, getAccessSecret());
}

function verifyRefreshToken(token) {
  return jwt.verify(token, getRefreshSecret());
}

module.exports = {
  getRefreshDurationMs,
  hashToken,
  generateTokenId,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
