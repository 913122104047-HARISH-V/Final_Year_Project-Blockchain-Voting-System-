import express from "express";
import { Party } from "../models/index.js";
import { protectAdmin } from "../middleware/auth.js";

const router = express.Router();

// GET /api/parties?election_id=xxx
router.get("/", async (req, res) => {
  try {
    const filter = req.query.election_id ? { election_id: req.query.election_id } : {};
    const parties = await Party.find(filter).sort({ name: 1 });
    res.json({ success: true, data: parties });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/parties
router.post("/", protectAdmin, async (req, res) => {
  try {
    const { election_id, name, symbol } = req.body;
    const party = await Party.create({ election_id, name, symbol });
    res.status(201).json({ success: true, data: party });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/parties/:id
router.put("/:id", protectAdmin, async (req, res) => {
  try {
    const party = await Party.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!party) return res.status(404).json({ success: false, message: "Party not found" });
    res.json({ success: true, data: party });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/parties/:id
router.delete("/:id", protectAdmin, async (req, res) => {
  try {
    await Party.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Party deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
