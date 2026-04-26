import cron from "node-cron";
import { Election } from "../models/index.js";

export const startElectionCron = () => {
  // Run every minute to check election status
  cron.schedule("* * * * *", async () => {
    try {
      const now = new Date();

      // Auto-activate UPCOMING elections
      await Election.updateMany(
        { status: "UPCOMING", start_time: { $lte: now } },
        { $set: { status: "ACTIVE" } }
      );

      // Auto-end ACTIVE elections
      await Election.updateMany(
        { status: "ACTIVE", end_time: { $lte: now } },
        { $set: { status: "ENDED" } }
      );
    } catch (err) {
      console.error("Cron job error:", err.message);
    }
  });

  console.log("Election cron job started");
};
