const express = require("express");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const User = require("../Models/userModel");
const authMiddleware = require("../Middlewares/authMiddleware");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "jakjsdgskasjbsabdjsd";
const IS_PROD = process.env.NODE_ENV === "production";

const generateToken = (user) => {
  return jwt.sign({ user }, JWT_SECRET, { expiresIn: "30d" });
};

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { message: "Too many attempts, please try again later" },
});

const secureCookieOptions = {
  httpOnly: true,
  secure: IS_PROD,
  sameSite: IS_PROD ? "None" : "Lax",
  path: "/",
  maxAge: 30 * 24 * 60 * 60 * 1000,
};

const publicCookieOptions = {
  httpOnly: false,
  secure: IS_PROD,
  sameSite: IS_PROD ? "None" : "Lax",
  path: "/",
  maxAge: 30 * 24 * 60 * 60 * 1000,
};

const clearSecureOptions = {
  httpOnly: true,
  secure: IS_PROD,
  sameSite: IS_PROD ? "None" : "Lax",
  path: "/",
};

const clearPublicOptions = {
  httpOnly: false,
  secure: IS_PROD,
  sameSite: IS_PROD ? "None" : "Lax",
  path: "/",
};

const setAuthCookies = (res, token, userId) => {
  res.cookie("AuthToken", token, secureCookieOptions);
  res.cookie("_user", userId, secureCookieOptions);
  res.cookie("isLoggedIn", "true", publicCookieOptions);
};

const clearAuthCookies = (res) => {
  res.clearCookie("AuthToken", clearSecureOptions);
  res.clearCookie("_user", clearSecureOptions);
  res.clearCookie("isLoggedIn", clearPublicOptions);
};

router.post("/signup", authLimiter, async (req, res) => {
  try {
    const username = req.body.username?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!username || !email || !password) {
      return res
        .status(400)
        .json({ message: "Username, email, and password are required" });
    }

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      return res.status(409).json({ message: "Username is already taken" });
    }

    const userData = await User.create({ username, email, password });
    const safeUser = {
      _id: userData._id,
      username: userData.username,
      email: userData.email,
    };

    const token = generateToken(safeUser);
    setAuthCookies(res, token, userData._id.toString());

    return res.status(201).json({
      message: "Signup successful",
      token,
      data: safeUser,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0]?.message || error.message;
      return res.status(400).json({ message: firstError });
    }
    return res.status(500).json({ message: "Signup failed" });
  }
});

router.post("/signin", authLimiter, async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const existingUser = await User.findOne({ email });
    if (!existingUser) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = existingUser.checkPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const safeUser = {
      _id: existingUser._id,
      username: existingUser.username,
      email: existingUser.email,
    };

    const token = generateToken(safeUser);
    setAuthCookies(res, token, existingUser._id.toString());

    return res.json({
      message: "Login successful",
      token,
      data: safeUser,
    });
  } catch (error) {
    return res.status(500).json({ message: "Signin failed" });
  }
});

router.post("/signout", (req, res) => {
  clearAuthCookies(res);
  return res.json({ message: "Signed out successfully" });
});

router.get("/me", authMiddleware, (req, res) => {
  return res.json({ data: req.user });
});

module.exports = router;
