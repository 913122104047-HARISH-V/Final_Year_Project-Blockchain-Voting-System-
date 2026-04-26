import express from "express";
import State from "../models/State.js";
import Constituency from "../models/Constituency.js";
import Voter from "../models/Voter.js";
import { Election, VoteTracking } from "../models/index.js";
import { protectAdmin } from "../middleware/auth.js";

const router = express.Router();

// GET /api/admin/stats
router.get("/stats", protectAdmin, async (req, res) => {
  try {
    const [states, constituencies, voters, activeElections, completedElections, totalVotes] = await Promise.all([
      State.countDocuments(),
      Constituency.countDocuments(),
      Voter.countDocuments({ is_active: true }),
      Election.countDocuments({ status: "ACTIVE" }),
      Election.countDocuments({ status: "ENDED" }),
      VoteTracking.countDocuments({ has_voted: true }),
    ]);

    res.json({
      success: true,
      data: { states, constituencies, voters, activeElections, completedElections, totalVotes },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/me
router.get("/me", protectAdmin, async (req, res) => {
  res.json({ success: true, data: req.admin });
});

export default router;
