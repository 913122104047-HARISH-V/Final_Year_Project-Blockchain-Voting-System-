import express from "express";
import State from "../models/State.js";
import { protectAdmin } from "../middleware/auth.js";

const router = express.Router();

// GET /api/states
router.get("/", async (req, res) => {
  try {
    const states = await State.find().sort({ name: 1 });
    res.json({ success: true, data: states });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/states/:id
router.get("/:id", async (req, res) => {
  try {
    const state = await State.findById(req.params.id);
    if (!state) return res.status(404).json({ success: false, message: "State not found" });
    res.json({ success: true, data: state });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/states
router.post("/", protectAdmin, async (req, res) => {
  try {
    const { name, total_constituencies, majority_mark } = req.body;
    const state = await State.create({ name, total_constituencies, majority_mark });
    res.status(201).json({ success: true, data: state });
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ success: false, message: "State name already exists" });
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/states/:id
router.put("/:id", protectAdmin, async (req, res) => {
  try {
    const state = await State.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!state) return res.status(404).json({ success: false, message: "State not found" });
    res.json({ success: true, data: state });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/states/:id
router.delete("/:id", protectAdmin, async (req, res) => {
  try {
    await State.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "State deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
