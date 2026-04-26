import mongoose from "mongoose";

const stateSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  total_constituencies: { type: Number, required: true, min: 1 },
  majority_mark: { type: Number, required: true, min: 1 },
}, { timestamps: true });

export default mongoose.model("State", stateSchema);
