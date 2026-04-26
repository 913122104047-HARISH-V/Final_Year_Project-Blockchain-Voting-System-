import mongoose from "mongoose";

// WalletBinding
const walletBindingSchema = new mongoose.Schema({
  voter_id: { type: mongoose.Schema.Types.ObjectId, ref: "Voter", required: true, unique: true },
  wallet_address: { type: String, required: true, unique: true, lowercase: true },
  is_primary: { type: Boolean, default: true },
  bound_at: { type: Date, default: Date.now },
}, { timestamps: true });

export const WalletBinding = mongoose.model("WalletBinding", walletBindingSchema);

// Election
const electionSchema = new mongoose.Schema({
  state_id: { type: mongoose.Schema.Types.ObjectId, ref: "State", required: true, index: true },
  on_chain_id: { type: String, default: null },
  title: { type: String, required: true, trim: true },
  status: { type: String, enum: ["UPCOMING", "ACTIVE", "ENDED"], default: "UPCOMING" },
  start_time: { type: Date, required: true },
  end_time: { type: Date, required: true },
  result_declared: { type: Boolean, default: false },
  created_by_admin: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },
}, { timestamps: true });

export const Election = mongoose.model("Election", electionSchema);

// ElectionConstituency
const electionConstituencySchema = new mongoose.Schema({
  election_id: { type: mongoose.Schema.Types.ObjectId, ref: "Election", required: true },
  constituency_id: { type: mongoose.Schema.Types.ObjectId, ref: "Constituency", required: true },
  status: { type: String, enum: ["active", "ended"], default: "active" },
}, { timestamps: true });

electionConstituencySchema.index({ election_id: 1, constituency_id: 1 }, { unique: true });

export const ElectionConstituency = mongoose.model("ElectionConstituency", electionConstituencySchema);

// Party
const partySchema = new mongoose.Schema({
  election_id: { type: mongoose.Schema.Types.ObjectId, ref: "Election", required: true },
  name: { type: String, required: true, trim: true },
  symbol: { type: String, required: true, trim: true },
}, { timestamps: true });

export const Party = mongoose.model("Party", partySchema);

// Candidate
const candidateSchema = new mongoose.Schema({
  election_id: { type: mongoose.Schema.Types.ObjectId, ref: "Election", required: true },
  on_chain_id: { type: String, default: null },
  constituency_id: { type: mongoose.Schema.Types.ObjectId, ref: "Constituency", required: true },
  name: { type: String, required: true, trim: true },
  party_id: { type: mongoose.Schema.Types.ObjectId, ref: "Party", required: true },
  wallet_address: { type: String, default: null },
  is_active: { type: Boolean, default: true },
}, { timestamps: true });

candidateSchema.index({ election_id: 1, constituency_id: 1 });

export const Candidate = mongoose.model("Candidate", candidateSchema);

// VoteTracking
const voteTrackingSchema = new mongoose.Schema({
  voter_id: { type: mongoose.Schema.Types.ObjectId, ref: "Voter", required: true },
  election_id: { type: mongoose.Schema.Types.ObjectId, ref: "Election", required: true },
  has_voted: { type: Boolean, default: false },
  voted_at: { type: Date },
  transaction_hash: { type: String },
}, { timestamps: true });

voteTrackingSchema.index({ voter_id: 1, election_id: 1 }, { unique: true });

export const VoteTracking = mongoose.model("VoteTracking", voteTrackingSchema);

// VerificationLog
const verificationLogSchema = new mongoose.Schema({
  voter_id: { type: mongoose.Schema.Types.ObjectId, ref: "Voter", required: true },
  otp_verified: { type: Boolean, default: false },
  face_verified: { type: Boolean, default: false },
  kyc_timestamp: { type: Date },
  ip_address: { type: String },
  device_info: { type: String },
}, { timestamps: true });

export const VerificationLog = mongoose.model("VerificationLog", verificationLogSchema);
