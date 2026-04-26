import express from "express";
import Constituency from "../models/Constituency.js";
import { protectAdmin } from "../middleware/auth.js";

const router = express.Router();

// GET /api/constituencies
router.get("/", async (req, res) => {
  try {
    const filter = req.query.state_id ? { state_id: req.query.state_id } : {};
    const constituencies = await Constituency.find(filter).populate("state_id", "name").sort({ name: 1 });
    res.json({ success: true, data: constituencies });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/constituencies/:id
router.get("/:id", async (req, res) => {
  try {
    const c = await Constituency.findById(req.params.id).populate("state_id", "name");
    if (!c) return res.status(404).json({ success: false, message: "Constituency not found" });
    res.json({ success: true, data: c });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/constituencies
router.post("/", protectAdmin, async (req, res) => {
  try {
    const { state_id, name, total_voters } = req.body;
    const c = await Constituency.create({ state_id, name, total_voters });
    res.status(201).json({ success: true, data: c });
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ success: false, message: "Constituency name already exists in this state" });
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/constituencies/:id
router.put("/:id", protectAdmin, async (req, res) => {
  try {
    const c = await Constituency.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!c) return res.status(404).json({ success: false, message: "Constituency not found" });
    res.json({ success: true, data: c });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/constituencies/:id
router.delete("/:id", protectAdmin, async (req, res) => {
  try {
    await Constituency.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Constituency deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
