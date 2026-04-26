import express from "express";
import { Election, ElectionConstituency, VoteTracking } from "../models/index.js";
import { protectAdmin, protectVoter } from "../middleware/auth.js";

const router = express.Router();

// GET /api/elections  (public)
router.get("/", async (req, res) => {
  try {
    const { status, state_id } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (state_id) filter.state_id = state_id;

    const elections = await Election.find(filter)
      .populate("state_id", "name majority_mark")
      .populate("created_by_admin", "name")
      .sort({ createdAt: -1 });

    res.json({ success: true, data: elections });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/elections/active  (public - latest active election)
router.get("/active", async (req, res) => {
  try {
    const election = await Election.findOne({ status: "ACTIVE" })
      .populate("state_id", "name majority_mark")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: election });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/elections/:id
router.get("/:id", async (req, res) => {
  try {
    const election = await Election.findById(req.params.id)
      .populate("state_id", "name majority_mark")
      .populate("created_by_admin", "name");
    if (!election) return res.status(404).json({ success: false, message: "Election not found" });
    res.json({ success: true, data: election });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/elections  (admin)
router.post("/", protectAdmin, async (req, res) => {
  try {
    const { title, state_id, start_time, end_time, constituency_ids } = req.body;

    const election = await Election.create({
      title, state_id, start_time, end_time,
      created_by_admin: req.admin._id,
      status: new Date(start_time) <= new Date() ? "ACTIVE" : "UPCOMING",
    });

    // Link constituencies
    if (constituency_ids?.length) {
      await ElectionConstituency.insertMany(
        constituency_ids.map(cid => ({ election_id: election._id, constituency_id: cid }))
      );
    }

    res.status(201).json({ success: true, data: election });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/elections/:id  (admin update)
router.put("/:id", protectAdmin, async (req, res) => {
  try {
    const election = await Election.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!election) return res.status(404).json({ success: false, message: "Election not found" });
    res.json({ success: true, data: election });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/elections/:id/end  (admin manually end)
// FIX: If the blockchain already ended the election but the DB was not updated
// (out-of-sync state), we force-sync the DB instead of returning an error.
// This handles the case where the chain call succeeded but the DB call failed,
// or where the admin clicks End twice.
router.post("/:id/end", protectAdmin, async (req, res) => {
  try {
    const election = await Election.findById(req.params.id);
    if (!election) return res.status(404).json({ success: false, message: "Election not found" });

    // If DB already says ENDED, just return success — idempotent.
    // The frontend may have called this twice due to a stale UI state.
    if (election.status === "ENDED") {
      return res.json({
        success: true,
        alreadyEnded: true,
        message: "Election was already marked as ended. Your database is now in sync.",
        data: election,
      });
    }

    election.status = "ENDED";
    election.end_time = new Date();
    await election.save();

    res.json({ success: true, message: "Election ended successfully.", data: election });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/elections/:id/declare-result  (admin)
router.post("/:id/declare-result", protectAdmin, async (req, res) => {
  try {
    const election = await Election.findById(req.params.id);
    if (!election) return res.status(404).json({ success: false, message: "Election not found" });
    if (election.status !== "ENDED")
      return res.status(400).json({ success: false, message: "Election must be ended before declaring results" });

    election.result_declared = true;
    await election.save();

    res.json({ success: true, message: "Results declared", data: election });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/elections/:id/set-onchain  (admin saves on-chain election ID after blockchain tx)
router.post("/:id/set-onchain", protectAdmin, async (req, res) => {
  try {
    const { on_chain_id } = req.body;
    const election = await Election.findByIdAndUpdate(
      req.params.id,
      { on_chain_id },
      { new: true }
    );
    res.json({ success: true, data: election });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/elections/:id/constituencies
router.get("/:id/constituencies", async (req, res) => {
  try {
    const ecs = await ElectionConstituency.find({ election_id: req.params.id })
      .populate("constituency_id");
    res.json({ success: true, data: ecs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/elections/:id/vote-status  (voter checks if they voted)
router.get("/:id/vote-status", protectVoter, async (req, res) => {
  try {
    const tracking = await VoteTracking.findOne({
      voter_id: req.voter._id,
      election_id: req.params.id,
    });
    res.json({ success: true, hasVoted: tracking?.has_voted || false, tracking });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/elections/:id/record-vote  (voter records vote after blockchain tx)
router.post("/:id/record-vote", protectVoter, async (req, res) => {
  try {
    const { transaction_hash, candidate_id } = req.body;
    const election = await Election.findById(req.params.id);
    if (!election || election.status !== "ACTIVE")
      return res.status(400).json({ success: false, message: "This election is not currently active. Voting may have ended or not started yet." });

    const existing = await VoteTracking.findOne({
      voter_id: req.voter._id,
      election_id: req.params.id,
    });
    if (existing?.has_voted)
      return res.status(400).json({ success: false, message: "You have already voted in this election. Each voter can only vote once per election." });

    await VoteTracking.findOneAndUpdate(
      { voter_id: req.voter._id, election_id: req.params.id },
      {
        has_voted: true,
        voted_at: new Date(),
        transaction_hash,
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, message: "Vote recorded", transaction_hash });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
