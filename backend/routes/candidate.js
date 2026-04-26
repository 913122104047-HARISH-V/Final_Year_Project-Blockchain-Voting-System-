import express from "express";
import { Candidate } from "../models/index.js";
import { protectAdmin, protectVoter } from "../middleware/auth.js";

const router = express.Router();

// GET /api/candidates?election_id=&constituency_id=
router.get("/", async (req, res) => {
  try {
    const filter = {};
    if (req.query.election_id) filter.election_id = req.query.election_id;
    if (req.query.constituency_id) filter.constituency_id = req.query.constituency_id;
    filter.is_active = true;

    const candidates = await Candidate.find(filter)
      .populate("party_id", "name symbol")
      .populate("constituency_id", "name")
      .sort({ name: 1 });

    res.json({ success: true, data: candidates });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/candidates/my-constituency  (voter gets candidates in their constituency for active election)
router.get("/my-constituency", protectVoter, async (req, res) => {
  try {
    const { election_id } = req.query;
    if (!election_id)
      return res.status(400).json({ success: false, message: "election_id required" });

    const candidates = await Candidate.find({
      election_id,
      constituency_id: req.voter.constituency_id,
      is_active: true,
    })
      .populate("party_id", "name symbol")
      .sort({ name: 1 });

    res.json({ success: true, data: candidates });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/candidates
router.post("/", protectAdmin, async (req, res) => {
  try {
    const { election_id, constituency_id, name, party_id, wallet_address } = req.body;
    const candidate = await Candidate.create({ election_id, constituency_id, name, party_id, wallet_address });
    res.status(201).json({ success: true, data: candidate });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/candidates/:id/set-onchain  (admin saves on-chain ID after blockchain tx)
router.patch("/:id/set-onchain", protectAdmin, async (req, res) => {
  try {
    const { on_chain_id } = req.body;
    const candidate = await Candidate.findByIdAndUpdate(
      req.params.id,
      { on_chain_id },
      { new: true }
    ).populate("party_id", "name symbol").populate("constituency_id", "name");
    if (!candidate) return res.status(404).json({ success: false, message: "Candidate not found" });
    res.json({ success: true, data: candidate });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/candidates/:id - also used to set on_chain_id after blockchain tx
router.put("/:id", protectAdmin, async (req, res) => {
  try {
    const candidate = await Candidate.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!candidate) return res.status(404).json({ success: false, message: "Candidate not found" });
    res.json({ success: true, data: candidate });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/candidates/:id
router.delete("/:id", protectAdmin, async (req, res) => {
  try {
    await Candidate.findByIdAndUpdate(req.params.id, { is_active: false });
    res.json({ success: true, message: "Candidate deactivated" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
