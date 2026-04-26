import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import Voter from "../models/Voter.js";

export const protectAdmin = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ success: false, message: "No token provided" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== "admin") return res.status(403).json({ success: false, message: "Access denied" });

    const admin = await Admin.findById(decoded.id).select("-password -otp");
    if (!admin || !admin.is_active) return res.status(401).json({ success: false, message: "Invalid token" });

    req.admin = admin;
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

export const protectVoter = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ success: false, message: "No token provided" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== "voter") return res.status(403).json({ success: false, message: "Access denied" });

    const voter = await Voter.findById(decoded.id).select("-otp");
    if (!voter || !voter.is_active) return res.status(401).json({ success: false, message: "Invalid token" });

    req.voter = voter;
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

export const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};
