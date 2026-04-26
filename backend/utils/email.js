// FIX 6: Removed hardcoded Gmail credentials.
// Now reads all config from environment variables via .env file.
// This prevents credentials from being leaked in source code or version control.
import nodemailer from "nodemailer";

if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
  console.warn(
    "[email] WARNING: EMAIL_USER or EMAIL_PASS is not set in .env. OTP emails will fail."
  );
}

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ✅ PLACE IT HERE (immediately after transporter creation)
transporter.verify((err, success) => {
  if (err) {
    console.log("❌ SMTP ERROR:", err);
  } else {
    console.log("✅ SMTP READY");
  }
});


export const sendOTP = async (email, otp, name) => {
  const mailOptions = {
    from: `"BlockVote System" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Your OTP for Blockchain Voting System",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a1a2e;">Verification Code</h2>
        <p>Hello <strong>${name}</strong>,</p>
        <p>Your OTP for login verification is:</p>
        <div style="background: #f0f0f0; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
          <h1 style="color: #0f3460; letter-spacing: 8px; font-size: 36px;">${otp}</h1>
        </div>
        <p>This OTP is valid for <strong>10 minutes</strong>.</p>
        <p>If you did not request this, please ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="color: #666; font-size: 12px;">Blockchain Voting System — Secure · Transparent · Tamper-proof</p>
      </div>
    `,
  };
  await transporter.sendMail(mailOptions);
};

export const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};
