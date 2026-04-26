// FIX 3: GET /api/results is now a public route (no auth required).
//         The HomePage fetches this to show "View Results" button.
// FIX 3: Route order fixed — "/" must be registered BEFORE "/:electionId"
//         otherwise Express matches "result/" as electionId.
import express from "express";
import { Election, Candidate, VoteTracking, Party } from "../models/index.js";

const router = express.Router();

// GET /api/results  — FIX 3: PUBLIC, no auth required
// Lists all elections where result_declared=true so HomePage can enable the button
router.get("/", async (req, res) => {
  try {
    const elections = await Election.find({ result_declared: true })
      .populate("state_id", "name")
      .sort({ updatedAt: -1 });
    res.json({ success: true, data: elections });
  } catch (err) {
    console.error("[results/]", err);
    res.status(500).json({ success: false, message: "Failed to load results." });
  }
});

// GET /api/results/:electionId  — PUBLIC (result must be declared)
router.get("/:electionId", async (req, res) => {
  try {
    const election = await Election.findById(req.params.electionId)
      .populate("state_id", "name majority_mark");

    if (!election)
      return res.status(404).json({ success: false, message: "Election not found." });

    // FIX 3: Only block if results not declared — allow public view once declared
    if (!election.result_declared)
      return res.status(403).json({
        success: false,
        message: "Results have not been published yet. Check back after the admin declares results.",
      });

    const candidates = await Candidate.find({ election_id: election._id, is_active: true })
      .populate("party_id", "name symbol")
      .populate("constituency_id", "name");

    // Group candidates by constituency
    const constituencyMap = {};
    for (const c of candidates) {
      const cid = c.constituency_id._id.toString();
      if (!constituencyMap[cid]) {
        constituencyMap[cid] = { constituency: c.constituency_id, candidates: [], winner: null };
      }
      constituencyMap[cid].candidates.push(c);
    }

    const constituencies = Object.values(constituencyMap).map((group) => ({
      ...group,
      totalVotes: group.candidates.reduce((sum, c) => sum + (c.voteCount || 0), 0),
    }));

    const parties = await Party.find({ election_id: election._id });
    const partySeatMap = {};
    for (const p of parties) {
      partySeatMap[p._id.toString()] = { party: p, seats: 0 };
    }

    const totalVotes = await VoteTracking.countDocuments({
      election_id: election._id,
      has_voted: true,
    });

    res.json({
      success: true,
      data: {
        election,
        constituencies,
        parties: Object.values(partySeatMap),
        totalVotes,
        majority_mark: election.state_id?.majority_mark,
      },
    });
  } catch (err) {
    console.error("[results/:electionId]", err);
    res.status(500).json({ success: false, message: "Failed to load election results." });
  }
});

export default router;
