import express from "express";
import Voter from "../models/Voter.js";
import { WalletBinding, VerificationLog } from "../models/index.js";
import { protectAdmin, protectVoter } from "../middleware/auth.js";
import { generateEmbedding } from "../utils/faceRecognition.js";

const router = express.Router();

// GET /api/voters  (admin)
router.get("/", protectAdmin, async (req, res) => {
  try {
    const { constituency_id, voter_status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (constituency_id) filter.constituency_id = constituency_id;
    if (voter_status) filter.voter_status = voter_status;

    const total = await Voter.countDocuments(filter);
    const voters = await Voter.find(filter)
      .populate("constituency_id", "name")
      .select("-face_embedding -otp -otp_expires")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, data: voters, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/voters/me  (voter)
router.get("/me", protectVoter, async (req, res) => {
  try {
    const voter = await Voter.findById(req.voter._id)
      .populate("constituency_id")
      .select("-face_embedding -otp -otp_expires");
    const walletBinding = await WalletBinding.findOne({ voter_id: req.voter._id });
    res.json({ success: true, data: { ...voter.toObject(), wallet: walletBinding?.wallet_address || null } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/voters/:id  (admin)
router.get("/:id", protectAdmin, async (req, res) => {
  try {
    const voter = await Voter.findById(req.params.id)
      .populate("constituency_id", "name")
      .select("-face_embedding -otp");
    if (!voter) return res.status(404).json({ success: false, message: "Voter not found" });
    res.json({ success: true, data: voter });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/voters  (admin adds voter)
router.post("/", protectAdmin, async (req, res) => {
  try {
    const { name, dob, gender, constituency_id, aadhaar_number, email, mobile, faceImage } = req.body;

    if (!faceImage)
      return res.status(400).json({ success: false, message: "Face image is required" });

    const face_embedding = await generateEmbedding(faceImage);

    const voter = await Voter.create({
      name, dob, gender, constituency_id, aadhaar_number, email, mobile,
      face_embedding,
      hasCompletedKYC: true,
      voter_status: "verified",
    });

    res.status(201).json({
      success: true,
      data: { ...voter.toObject(), face_embedding: undefined },
    });
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ success: false, message: "Aadhaar, email or mobile already registered" });
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/voters/bulk  (admin bulk upload)
router.post("/bulk", protectAdmin, async (req, res) => {
  try {
    const { voters } = req.body; // array of voter objects (without faceImage, just basic data)
    if (!Array.isArray(voters) || voters.length === 0)
      return res.status(400).json({ success: false, message: "Voters array required" });

    const created = [];
    const errors = [];

    for (const v of voters) {
      try {
        const voter = await Voter.create({ ...v, voter_status: "pending", hasCompletedKYC: false });
        created.push(voter._id);
      } catch (e) {
        errors.push({ data: v, error: e.message });
      }
    }

    res.json({ success: true, created: created.length, errors });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/voters/:id  (admin update)
router.put("/:id", protectAdmin, async (req, res) => {
  try {
    const { faceImage, ...rest } = req.body;
    if (faceImage) {
      rest.face_embedding = await generateEmbedding(faceImage);
    }
    const voter = await Voter.findByIdAndUpdate(req.params.id, rest, { new: true }).select("-face_embedding -otp");
    if (!voter) return res.status(404).json({ success: false, message: "Voter not found" });
    res.json({ success: true, data: voter });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/voters/:id/status  (admin approve/reject voter)
router.patch("/:id/status", protectAdmin, async (req, res) => {
  try {
    const { voter_status } = req.body;
    if (!["pending", "verified", "rejected"].includes(voter_status))
      return res.status(400).json({ success: false, message: "Invalid status" });
    const voter = await Voter.findByIdAndUpdate(
      req.params.id,
      { voter_status, ...(voter_status === "verified" ? { hasCompletedKYC: true } : {}) },
      { new: true }
    ).select("-face_embedding -otp");
    if (!voter) return res.status(404).json({ success: false, message: "Voter not found" });
    res.json({ success: true, data: voter });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/voters/:id
router.delete("/:id", protectAdmin, async (req, res) => {
  try {
    await Voter.findByIdAndUpdate(req.params.id, { is_active: false });
    res.json({ success: true, message: "Voter deactivated" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/voters/bind-wallet  (voter binds their wallet)
router.post("/bind-wallet", protectVoter, async (req, res) => {
  try {
    const { wallet_address } = req.body;
    if (!wallet_address)
      return res.status(400).json({ success: false, message: "Wallet address required" });

    const existing = await WalletBinding.findOne({ wallet_address: wallet_address.toLowerCase() });
    if (existing && existing.voter_id.toString() !== req.voter._id.toString())
      return res.status(400).json({ success: false, message: "Wallet already bound to another voter" });

    const binding = await WalletBinding.findOneAndUpdate(
      { voter_id: req.voter._id },
      { wallet_address: wallet_address.toLowerCase(), bound_at: new Date() },
      { upsert: true, new: true }
    );

    res.json({ success: true, data: binding });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
