import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { createAccessToken, createRefreshToken, hashToken, compareToken } from "../utils/tokens.js";

const safeUser = (user) => ({ id: user._id, name: user.name, email: user.email, role: user.role, studentId: user.studentId });

export async function register(req, res, next) {
  try {
    const { name, email, password, studentId } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: "Name, email and password are required" });
    if (password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters" });
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ message: "Email is already registered" });
    const user = await User.create({
      name, email, password: await bcrypt.hash(password, 12), studentId,
      role: "student"
    });
    const accessToken = createAccessToken(user);
    const refreshToken = createRefreshToken(user);
    user.refreshTokenHash = await hashToken(refreshToken);
    await user.save();
    res.status(201).json({ user: safeUser(user), accessToken, refreshToken });
  } catch (e) { next(e); }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || "").toLowerCase() }).select("+password +refreshTokenHash");
    if (!user || !(await bcrypt.compare(password || "", user.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    const accessToken = createAccessToken(user);
    const refreshToken = createRefreshToken(user);
    user.refreshTokenHash = await hashToken(refreshToken);
    await user.save();
    res.json({ user: safeUser(user), accessToken, refreshToken });
  } catch (e) { next(e); }
}

export async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ message: "Refresh token required" });
    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    if (payload.type !== "refresh") return res.status(401).json({ message: "Invalid refresh token" });
    const user = await User.findById(payload.id).select("+refreshTokenHash");
    if (!user || !user.refreshTokenHash || !(await compareToken(refreshToken, user.refreshTokenHash))) {
      return res.status(401).json({ message: "Refresh token revoked or invalid" });
    }
    const newRefreshToken = createRefreshToken(user);
    user.refreshTokenHash = await hashToken(newRefreshToken);
    await user.save();
    res.json({ accessToken: createAccessToken(user), refreshToken: newRefreshToken });
  } catch (e) { res.status(401).json({ message: "Invalid or expired refresh token" }); }
}

export async function logout(req, res, next) {
  try {
    const user = await User.findById(req.user._id).select("+refreshTokenHash");
    user.refreshTokenHash = undefined;
    await user.save();
    res.json({ message: "Logged out successfully" });
  } catch (e) { next(e); }
}

export async function me(req, res) {
  res.json({ user: safeUser(req.user) });
}
