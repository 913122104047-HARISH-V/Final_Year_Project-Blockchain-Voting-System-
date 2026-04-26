import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const voterSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  dob: { type: Date, required: true },
  gender: { type: String, enum: ["male", "female", "other"], required: true },
  constituency_id: { type: mongoose.Schema.Types.ObjectId, ref: "Constituency", required: true, index: true },
  aadhaar_number: { type: String, required: true, unique: true, index: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  mobile: { type: String, required: true, unique: true },
  face_embedding: { type: [Number], default: [] },
  hasCompletedKYC: { type: Boolean, default: false },
  voter_status: { type: String, enum: ["pending", "verified", "rejected"], default: "pending" },
  is_active: { type: Boolean, default: true },
  otp: { type: String },
  otp_expires: { type: Date },
}, { timestamps: true });

export default mongoose.model("Voter", voterSchema);
