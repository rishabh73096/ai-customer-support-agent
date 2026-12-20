require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const User = require("../models/User");

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  const name = (process.env.ADMIN_NAME || "Platform Admin").trim();

  if (!email || !password) {
    console.error(
      "ADMIN_EMAIL and ADMIN_PASSWORD must be set in environment to provision an admin."
    );
    process.exit(1);
  }
  if (password.length < 8) {
    console.error("ADMIN_PASSWORD must be at least 8 characters.");
    process.exit(1);
  }

  const conn = await connectDB();
  if (!conn) {
    console.error("Cannot provision admin: MongoDB connection failed.");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const existing = await User.findOne({ email });

  if (existing) {
    existing.role = "admin";
    existing.isActive = true;
    existing.isProtectedAdmin = true;
    existing.passwordHash = passwordHash;
    await existing.save();
    console.log(`Updated protected admin account for ${email}`);
  } else {
    await User.create({
      name,
      email,
      passwordHash,
      role: "admin",
      isActive: true,
      isProtectedAdmin: true,
    });
    console.log(`Provisioned protected admin account for ${email}`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch((err) => {
  console.error("Admin provisioning failed:", err.message);
  process.exit(1);
});
