// FIX 1: All auth steps now return specific, human-readable error messages.
// FIX 1: OTP send failure is caught separately and reported (was silently swallowed).
// FIX 2: Face verify errors are forwarded from face service with hint text.
// FIX 4: vote-status check and record-vote are scoped to election_id — same voter
//        can vote in multiple different elections (the original bug was a DB index issue,
//        but the route logic also needed to be crystal clear).
import express from "express";
import Admin from "../models/Admin.js";
import Voter from "../models/Voter.js";
import { generateOTP, sendOTP } from "../utils/email.js";
import { verifyFace } from "../utils/faceRecognition.js";
import { generateToken } from "../middleware/auth.js";

const router = express.Router();

// ─── ADMIN AUTH ─────────────────────────────────────────────────────────────────

// POST /api/auth/admin/login  — step 1: email + password → send OTP
router.post("/admin/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // FIX 1: Separate validation messages
    if (!email)
      return res.status(400).json({ success: false, message: "Email address is required." });
    if (!password)
      return res.status(400).json({ success: false, message: "Password is required." });

    const admin = await Admin.findOne({ email: email.toLowerCase().trim() });

    // FIX 1: Distinguish "account not found" from "wrong password"
    if (!admin)
      return res.status(401).json({
        success: false,
        message: "No admin account found with this email address.",
      });

    if (!admin.is_active)
      return res.status(403).json({
        success: false,
        message: "This admin account has been deactivated. Contact your system administrator.",
      });

    const isMatch = await admin.comparePassword(password);
    if (!isMatch)
      return res.status(401).json({
        success: false,
        message: "Incorrect password. Please try again.",
      });

    const otp = generateOTP();
    admin.otp = otp;
    admin.otp_expires = new Date(Date.now() + 10 * 60 * 1000); // 10 min
    await admin.save();

    // FIX 1: Catch OTP email failures and surface them instead of crashing
    try {
      await sendOTP(admin.email, otp, admin.name);
    } catch (emailErr) {
      console.error("[auth] Failed to send OTP email:", emailErr.message);
      return res.status(500).json({
        success: false,
        message:
          "Your credentials are correct but we could not send the OTP email. " +
          "Please check EMAIL_USER / EMAIL_PASS in your .env file and try again.",
      });
    }

    res.json({
      success: true,
      message: `OTP sent to ${admin.email}. Valid for 10 minutes.`,
      adminId: admin._id,
    });
  } catch (err) {
    console.error("[auth/admin/login]", err);
    res.status(500).json({ success: false, message: "Login failed. Please try again." });
  }
});

// POST /api/auth/admin/verify-otp  — step 2
router.post("/admin/verify-otp", async (req, res) => {
  try {
    const { adminId, otp } = req.body;
    if (!adminId || !otp)
      return res.status(400).json({ success: false, message: "OTP is required." });

    const admin = await Admin.findById(adminId);
    if (!admin)
      return res.status(404).json({ success: false, message: "Session expired. Please log in again." });

    // FIX 1: Separate "wrong OTP" from "expired OTP"
    if (admin.otp_expires < new Date()) {
      admin.otp = undefined;
      admin.otp_expires = undefined;
      await admin.save();
      return res.status(400).json({
        success: false,
        message: "This OTP has expired. Please go back and request a new one.",
      });
    }

    if (admin.otp !== String(otp).trim()) {
      return res.status(400).json({
        success: false,
        message: "Incorrect OTP. Please check your email and try again.",
      });
    }

    admin.otp = undefined;
    admin.otp_expires = undefined;
    await admin.save();

    const faceToken = generateToken(admin._id, "admin-face-pending");
    res.json({ success: true, message: "OTP verified successfully.", faceToken });
  } catch (err) {
    console.error("[auth/admin/verify-otp]", err);
    res.status(500).json({ success: false, message: "OTP verification failed. Please try again." });
  }
});

// POST /api/auth/admin/verify-face  — step 3
router.post("/admin/verify-face", async (req, res) => {
  try {
    const { adminId, faceImage } = req.body;
    if (!adminId || !faceImage)
      return res.status(400).json({ success: false, message: "Face image is required." });

    const admin = await Admin.findById(adminId);
    if (!admin)
      return res.status(404).json({ success: false, message: "Session expired. Please log in again." });

    if (!admin.face_embedding || admin.face_embedding.length === 0)
      return res.status(400).json({
        success: false,
        message: "No face photo is registered for this admin account. Contact your system administrator.",
      });

    let result;
    try {
      result = await verifyFace(faceImage, admin.face_embedding);
    } catch (faceErr) {
      // FIX 2: Face service errors surfaced clearly, not swallowed
      return res.status(503).json({
        success: false,
        message: `Face recognition service error: ${faceErr.message}`,
        hint: "Ensure the face service (uvicorn) is running on port 8000.",
      });
    }

    // FIX 2: Return the detailed message + hint from face service, not a generic one
    if (!result.verified) {
      return res.status(401).json({
        success: false,
        message: result.message || "Face verification failed.",
        hint: result.hint || "Try better lighting and look straight at the camera.",
      });
    }

    const token = generateToken(admin._id, "admin");
    res.json({
      success: true,
      message: "Face verified. Login successful.",
      token,
      admin: { id: admin._id, name: admin.name, email: admin.email },
    });
  } catch (err) {
    console.error("[auth/admin/verify-face]", err);
    res.status(500).json({ success: false, message: "Face verification failed. Please try again." });
  }
});

// POST /api/auth/admin/resend-otp  — FIX 1: new endpoint to resend OTP
router.post("/admin/resend-otp", async (req, res) => {
  try {
    const { adminId } = req.body;
    const admin = await Admin.findById(adminId);
    if (!admin)
      return res.status(404).json({ success: false, message: "Session not found. Please log in again." });

    const otp = generateOTP();
    admin.otp = otp;
    admin.otp_expires = new Date(Date.now() + 10 * 60 * 1000);
    await admin.save();

    try {
      await sendOTP(admin.email, otp, admin.name);
    } catch (emailErr) {
      return res.status(500).json({
        success: false,
        message: "Failed to send OTP email. Check your .env EMAIL settings.",
      });
    }

    res.json({ success: true, message: `New OTP sent to ${admin.email}.` });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to resend OTP." });
  }
});

// ─── VOTER AUTH ──────────────────────────────────────────────────────────────────

// POST /api/auth/voter/login  — step 1: email or mobile → send OTP
router.post("/voter/login", async (req, res) => {
  try {
    const { identifier } = req.body;
    if (!identifier)
      return res.status(400).json({
        success: false,
        message: "Please enter your registered email address or mobile number.",
      });

    const voter = await Voter.findOne({
      $or: [
        { email: identifier.toLowerCase().trim() },
        { mobile: identifier.trim() },
      ],
    });

    // FIX 1: Specific messages for each failure condition
    if (!voter)
      return res.status(404).json({
        success: false,
        message:
          "No voter account found with this email or mobile number. " +
          "Please check your details or contact the election admin.",
      });

    if (!voter.is_active)
      return res.status(403).json({
        success: false,
        message: "Your voter account has been deactivated. Please contact the election admin.",
      });

    if (voter.voter_status === "pending")
      return res.status(403).json({
        success: false,
        message: "Your voter registration is still pending approval. Please wait for admin verification.",
      });

    if (voter.voter_status === "rejected")
      return res.status(403).json({
        success: false,
        message: "Your voter registration was rejected. Please contact the election admin.",
      });

    if (voter.voter_status !== "verified")
      return res.status(403).json({
        success: false,
        message: "Your account is not verified yet. Please contact the election admin.",
      });

    const otp = generateOTP();
    voter.otp = otp;
    voter.otp_expires = new Date(Date.now() + 10 * 60 * 1000);
    await voter.save();

    // FIX 1: Surface email send failures
    try {
      await sendOTP(voter.email, otp, voter.name);
    } catch (emailErr) {
      console.error("[auth] Failed to send voter OTP email:", emailErr.message);
      return res.status(500).json({
        success: false,
        message:
          "Your account was found but we could not send the OTP email. " +
          "Please check EMAIL settings or contact the election admin.",
      });
    }

    res.json({
      success: true,
      message: `OTP sent to your registered email (${voter.email}). Valid for 10 minutes.`,
      voterId: voter._id,
    });
  } catch (err) {
    console.error("[auth/voter/login]", err);
    res.status(500).json({ success: false, message: "Login failed. Please try again." });
  }
});

// POST /api/auth/voter/verify-otp  — step 2
router.post("/voter/verify-otp", async (req, res) => {
  try {
    const { voterId, otp } = req.body;
    if (!voterId || !otp)
      return res.status(400).json({ success: false, message: "OTP is required." });

    const voter = await Voter.findById(voterId);
    if (!voter)
      return res.status(404).json({ success: false, message: "Session expired. Please log in again." });

    // FIX 1: Separate expired vs wrong OTP
    if (voter.otp_expires < new Date()) {
      voter.otp = undefined;
      voter.otp_expires = undefined;
      await voter.save();
      return res.status(400).json({
        success: false,
        message: "This OTP has expired (10 minute limit). Please go back and request a new one.",
      });
    }

    if (voter.otp !== String(otp).trim()) {
      return res.status(400).json({
        success: false,
        message: "Incorrect OTP. Please check your email and enter the 6-digit code exactly.",
      });
    }

    voter.otp = undefined;
    voter.otp_expires = undefined;
    await voter.save();

    res.json({ success: true, message: "OTP verified successfully." });
  } catch (err) {
    console.error("[auth/voter/verify-otp]", err);
    res.status(500).json({ success: false, message: "OTP verification failed. Please try again." });
  }
});

// POST /api/auth/voter/verify-face  — step 3
router.post("/voter/verify-face", async (req, res) => {
  try {
    const { voterId, faceImage } = req.body;
    if (!voterId || !faceImage)
      return res.status(400).json({ success: false, message: "Face image is required." });

    const voter = await Voter.findById(voterId).populate("constituency_id");
    if (!voter)
      return res.status(404).json({ success: false, message: "Session expired. Please log in again." });

    if (!voter.face_embedding || voter.face_embedding.length === 0)
      return res.status(400).json({
        success: false,
        message:
          "No face photo found for your account. " +
          "Please contact the election admin to upload your face photo.",
      });

    let result;
    try {
      result = await verifyFace(faceImage, voter.face_embedding);
    } catch (faceErr) {
      // FIX 2: Service errors surface clearly
      return res.status(503).json({
        success: false,
        message: `Face recognition service error: ${faceErr.message}`,
        hint: "Ensure the face service (uvicorn) is running on port 8000.",
      });
    }

    // FIX 2: Forward the specific message + hint from face service
    if (!result.verified) {
      return res.status(401).json({
        success: false,
        message: result.message || "Face verification failed. Your face does not match our records.",
        hint:
          result.hint ||
          "Tips: use good lighting, remove glasses, look straight at the camera. " +
          "The photo was taken in a different location — that is OK, we only compare faces.",
      });
    }

    const token = generateToken(voter._id, "voter");
    res.json({
      success: true,
      message: "Identity verified. Welcome!",
      token,
      voter: {
        id: voter._id,
        name: voter.name,
        email: voter.email,
        constituency: voter.constituency_id,
        hasCompletedKYC: voter.hasCompletedKYC,
      },
    });
  } catch (err) {
    console.error("[auth/voter/verify-face]", err);
    res.status(500).json({ success: false, message: "Face verification failed. Please try again." });
  }
});

// POST /api/auth/voter/resend-otp  — FIX 1: new endpoint so voter can resend OTP
router.post("/voter/resend-otp", async (req, res) => {
  try {
    const { voterId } = req.body;
    const voter = await Voter.findById(voterId);
    if (!voter)
      return res.status(404).json({ success: false, message: "Session not found. Please log in again." });

    const otp = generateOTP();
    voter.otp = otp;
    voter.otp_expires = new Date(Date.now() + 10 * 60 * 1000);
    await voter.save();

    try {
      await sendOTP(voter.email, otp, voter.name);
    } catch (emailErr) {
      return res.status(500).json({
        success: false,
        message: "Failed to send OTP email. Check your .env EMAIL settings.",
      });
    }

    res.json({ success: true, message: `New OTP sent to ${voter.email}.` });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to resend OTP." });
  }
});

export default router;
