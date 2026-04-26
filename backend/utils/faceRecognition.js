// FIX 2: verifyFace now returns the full {verified, message, hint, distance, threshold}
// object from the face service instead of throwing on non-verified.
// This means auth.js can forward the specific message to the frontend.
import axios from "axios";

const FACE_SERVICE_URL = process.env.FACE_SERVICE_URL || "http://localhost:8000";

/**
 * Generate face embedding from base64 image.
 */
export const generateEmbedding = async (base64Image) => {
  try {
    const response = await axios.post(
      `${FACE_SERVICE_URL}/embed`,
      { image: base64Image },
      { timeout: 30000 }
    );
    if (!response.data.success) {
      throw new Error(response.data.message || "Face embedding failed.");
    }
    return response.data.embedding;
  } catch (error) {
    if (error.response?.data?.message) throw new Error(error.response.data.message);
    if (error.code === "ECONNREFUSED")
      throw new Error(
        "Face recognition service is not running. " +
        "Start it with: cd face_service && uvicorn main:app --port 8000"
      );
    throw new Error(error.message || "Face recognition service unavailable.");
  }
};

/**
 * Verify a live face image against a stored embedding.
 * FIX 2: Returns the full result object (including message + hint) so the
 * caller can decide what to do — does NOT throw on mismatch.
 * Only throws on network/service errors.
 */
export const verifyFace = async (base64Image, storedEmbedding) => {
  try {
    const response = await axios.post(
      `${FACE_SERVICE_URL}/verify`,
      { image: base64Image, embedding: storedEmbedding },
      { timeout: 30000 }
    );

    // Service returned a structured response (even for mismatch)
    return {
      verified: response.data.verified || false,
      message: response.data.message || "",
      hint: response.data.hint || "",
      distance: response.data.distance ?? 1.0,
      threshold: response.data.threshold ?? 0.55,
    };
  } catch (error) {
    if (error.code === "ECONNREFUSED")
      throw new Error(
        "Face recognition service is not running. " +
        "Start it with: cd face_service && uvicorn main:app --port 8000"
      );
    if (error.response?.data?.message) throw new Error(error.response.data.message);
    throw new Error(error.message || "Face recognition service unavailable.");
  }
};
