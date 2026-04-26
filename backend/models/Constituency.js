import mongoose from "mongoose";

const constituencySchema = new mongoose.Schema({
  state_id: { type: mongoose.Schema.Types.ObjectId, ref: "State", required: true, index: true },
  name: { type: String, required: true, trim: true },
  total_voters: { type: Number, default: 0 },
}, { timestamps: true });

constituencySchema.index({ state_id: 1, name: 1 }, { unique: true });

export default mongoose.model("Constituency", constituencySchema);
