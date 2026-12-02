const bcrypt = require("bcryptjs");
const User = require("../model/User");
const Session = require("../model/Session");
const {
  getRefreshDurationMs,
  hashToken,
  generateTokenId,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require("../utils/authTokens");

function extractClientMeta(req) {
  const forwarded = req.headers["x-forwarded-for"];
  const ipAddress =
    typeof forwarded === "string"
      ? forwarded.split(",")[0].trim()
      : req.ip || "";
  const userAgent = String(req.headers["user-agent"] || "Unknown device").slice(
    0,
    240
  );
  return { ipAddress, userAgent };
}

async function createUserSession(user, req) {
  const tokenId = generateTokenId();
  const refreshToken = signRefreshToken({ userId: user._id, tokenId });
  const accessToken = signAccessToken({ userId: user._id, tokenId });
  const { ipAddress, userAgent } = extractClientMeta(req);

  const session = await Session.create({
    user: user._id,
    tokenId,
    refreshTokenHash: hashToken(refreshToken),
    userAgent,
    ipAddress,
    lastActiveAt: new Date(),
    expiresAt: new Date(Date.now() + getRefreshDurationMs()),
  });

  return { accessToken, refreshToken, session };
}

// POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!name || name.length < 2) {
      return res
        .status(400)
        .json({ message: "Full name must be at least 2 characters" });
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: "Please provide a valid email" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      passwordHash,
      lastLoginAt: new Date(),
    });

    const { accessToken, refreshToken, session } = await createUserSession(
      user,
      req
    );

    res.status(201).json({
      user: user.toSafeObject(),
      accessToken,
      refreshToken,
      currentSessionId: session._id,
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to create account", error: err.message });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const { accessToken, refreshToken, session } = await createUserSession(
      user,
      req
    );

    res.status(200).json({
      user: user.toSafeObject(),
      accessToken,
      refreshToken,
      currentSessionId: session._id,
    });
  } catch (err) {
    res.status(500).json({ message: "Login failed", error: err.message });
  }
};

// POST /api/auth/refresh
exports.refresh = async (req, res) => {
  try {
    const refreshToken = String(req.body.refreshToken || "").trim();
    if (!refreshToken) {
      return res.status(400).json({ message: "Refresh token is required" });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      return res
        .status(401)
        .json({ message: "Refresh token expired or invalid" });
    }

    if (decoded.type !== "refresh" || !decoded.sub || !decoded.jti) {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    const session = await Session.findOne({
      tokenId: decoded.jti,
      user: decoded.sub,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }).select("+refreshTokenHash");

    if (!session) {
      return res.status(401).json({ message: "Session is no longer active" });
    }

    if (hashToken(refreshToken) !== session.refreshTokenHash) {
      session.revokedAt = new Date();
      await session.save();
      return res.status(401).json({ message: "Refresh token mismatch" });
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({ message: "User account not found" });
    }

    const newTokenId = generateTokenId();
    const newRefreshToken = signRefreshToken({
      userId: user._id,
      tokenId: newTokenId,
    });
    const newAccessToken = signAccessToken({
      userId: user._id,
      tokenId: newTokenId,
    });

    session.tokenId = newTokenId;
    session.refreshTokenHash = hashToken(newRefreshToken);
    session.lastActiveAt = new Date();
    session.expiresAt = new Date(Date.now() + getRefreshDurationMs());
    await session.save();

    res.status(200).json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      currentSessionId: session._id,
      user: user.toSafeObject(),
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to refresh session", error: err.message });
  }
};

// POST /api/auth/logout
exports.logout = async (req, res) => {
  try {
    req.session.revokedAt = new Date();
    await req.session.save();
    res.status(200).json({ message: "Signed out successfully" });
  } catch (err) {
    res.status(500).json({ message: "Logout failed", error: err.message });
  }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  res.status(200).json({
    user: req.user.toSafeObject(),
    currentSessionId: req.session._id,
  });
};

// GET /api/auth/users - List workspace users for task assignment
exports.listUsers = async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    const filter = q
      ? {
          $or: [
            { name: { $regex: q, $options: "i" } },
            { email: { $regex: q, $options: "i" } },
          ],
        }
      : {};

    const users = await User.find(filter)
      .select("name email avatarColor")
      .sort({ name: 1 })
      .lean();

    res.status(200).json({
      count: users.length,
      users: users.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        avatarColor: u.avatarColor,
      })),
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to load users", error: err.message });
  }
};

// GET /api/auth/sessions
exports.getSessions = async (req, res) => {
  try {
    const sessions = await Session.find({
      user: req.user._id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    })
      .sort({ lastActiveAt: -1 })
      .lean();

    const formatted = sessions.map((s) => ({
      id: s._id,
      userAgent: s.userAgent,
      ipAddress: s.ipAddress,
      lastActiveAt: s.lastActiveAt,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      isCurrent: String(s._id) === String(req.session._id),
    }));

    res.status(200).json({ count: formatted.length, sessions: formatted });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to load sessions", error: err.message });
  }
};

// DELETE /api/auth/sessions/:id
exports.revokeSession = async (req, res) => {
  try {
    const session = await Session.findOne({
      _id: req.params.id,
      user: req.user._id,
      revokedAt: null,
    });

    if (!session) {
      return res.status(404).json({ message: "Active session not found" });
    }

    session.revokedAt = new Date();
    await session.save();

    res.status(200).json({
      message: "Session revoked",
      revokedCurrent: String(session._id) === String(req.session._id),
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to revoke session", error: err.message });
  }
};

// DELETE /api/auth/sessions
exports.revokeOtherSessions = async (req, res) => {
  try {
    const result = await Session.updateMany(
      {
        user: req.user._id,
        _id: { $ne: req.session._id },
        revokedAt: null,
      },
      { $set: { revokedAt: new Date() } }
    );

    res.status(200).json({
      message: "Other sessions signed out",
      revokedCount: result.modifiedCount || 0,
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to revoke other sessions", error: err.message });
  }
};
