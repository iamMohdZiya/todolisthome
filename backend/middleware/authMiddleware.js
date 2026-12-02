const Session = require("../model/Session");
const User = require("../model/User");
const { verifyAccessToken } = require("../utils/authTokens");

exports.protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ message: "Authentication token missing" });
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      return res.status(401).json({ message: "Access token expired or invalid" });
    }

    if (decoded.type !== "access" || !decoded.sub || !decoded.jti) {
      return res.status(401).json({ message: "Invalid token payload" });
    }

    const session = await Session.findOne({
      tokenId: decoded.jti,
      user: decoded.sub,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      return res.status(401).json({ message: "Session expired or revoked" });
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({ message: "User account no longer exists" });
    }

    // Throttle lastActiveAt writes to once per minute per session
    if (Date.now() - new Date(session.lastActiveAt).getTime() > 60_000) {
      session.lastActiveAt = new Date();
      await session.save();
    }

    req.user = user;
    req.session = session;
    next();
  } catch (err) {
    res.status(500).json({ message: "Authentication error", error: err.message });
  }
};
