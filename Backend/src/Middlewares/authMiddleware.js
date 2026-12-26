const jwt = require("jsonwebtoken");
const User = require("../Models/userModel");

const JWT_SECRET = process.env.JWT_SECRET || "jakjsdgskasjbsabdjsd";

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : null;
    const token = bearerToken || req.cookies?.AuthToken;

    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const userId = decoded?.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Invalid token" });
    }

    const currentUser = await User.findById(userId).select("-password");
    if (!currentUser) {
      return res.status(401).json({ message: "User not found" });
    }

    req.user = currentUser;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

module.exports = authMiddleware;
