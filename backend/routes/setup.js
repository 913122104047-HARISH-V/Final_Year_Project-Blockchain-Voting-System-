import express from "express";
import Admin from "../models/Admin.js";
import { generateEmbedding } from "../utils/faceRecognition.js";

const router = express.Router();

// GET /api/setup/status
router.get("/status", async (req, res) => {
  try {
    const adminExists = await Admin.countDocuments();
    res.json({ success: true, setupRequired: adminExists === 0 });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/setup/admin
router.post("/admin", async (req, res) => {
  try {
    const adminExists = await Admin.countDocuments();
    if (adminExists > 0) {
      return res.status(403).json({ success: false, message: "Setup already completed. Admin already exists." });
    }

    const { name, email, password, faceImage } = req.body;
    if (!name || !email || !password || !faceImage) {
      return res.status(400).json({ success: false, message: "All fields including face image are required" });
    }

    // Generate face embedding
    const face_embedding = await generateEmbedding(faceImage);

    const admin = await Admin.create({ name, email, password, face_embedding });

    res.status(201).json({
      success: true,
      message: "Admin created successfully. Setup complete.",
      admin: { id: admin._id, name: admin.name, email: admin.email },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
