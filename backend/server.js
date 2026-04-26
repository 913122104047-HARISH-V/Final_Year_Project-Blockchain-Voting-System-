import express from "express";
import cors from "cors";
import "dotenv/config"; 
import { connectDB } from "./config/db.js";
import { startElectionCron } from "./utils/cronJobs.js";

// Routes
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";
import voterRoutes from "./routes/voter.js";
import electionRoutes from "./routes/election.js";
import stateRoutes from "./routes/state.js";
import constituencyRoutes from "./routes/constituency.js";
import partyRoutes from "./routes/party.js";
import candidateRoutes from "./routes/candidate.js";
import resultRoutes from "./routes/result.js";
import setupRoutes from "./routes/setup.js";


const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true,
}));

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API Routes
app.use("/api/setup", setupRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/voters", voterRoutes);
app.use("/api/elections", electionRoutes);
app.use("/api/states", stateRoutes);
app.use("/api/constituencies", constituencyRoutes);
app.use("/api/parties", partyRoutes);
app.use("/api/candidates", candidateRoutes);
app.use("/api/results", resultRoutes);

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

// Start cron jobs
startElectionCron();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
});
