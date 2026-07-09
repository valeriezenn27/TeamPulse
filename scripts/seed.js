/* eslint-disable @typescript-eslint/no-var-requires */
require("dotenv").config({ path: ".env.local" });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const MONGODB_URI = process.env.MONGODB_URI;
const ORG_EMAIL_DOMAIN = process.env.NEXT_PUBLIC_ORG_EMAIL_DOMAIN || "example.com";

if (!MONGODB_URI) {
  console.error("Missing MONGODB_URI. Set it in .env.local first (see .env.example).");
  process.exit(1);
}

// Minimal schema mirroring src/lib/models/User.ts — kept standalone so this
// plain Node script doesn't need to import TypeScript source.
const UserSchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, unique: true, lowercase: true, trim: true },
    passwordHash: String,
    department: String,
    jobTitle: String,
    avatarUrl: String,
    bio: String,
  },
  { timestamps: true }
);

const User = mongoose.models.User || mongoose.model("User", UserSchema);

const DEMO_PASSWORD = "TeamPulse123!";

const demoUsers = [
  {
    name: "Admin User",
    email: `admin@${ORG_EMAIL_DOMAIN}`,
    department: "IT",
    jobTitle: "System Administrator",
    bio: "TeamPulse admin account.",
  },
  {
    name: "Jane Doe",
    email: `jane.doe@${ORG_EMAIL_DOMAIN}`,
    department: "Engineering",
    jobTitle: "Software Engineer",
  },
  {
    name: "John Smith",
    email: `john.smith@${ORG_EMAIL_DOMAIN}`,
    department: "Human Resources",
    jobTitle: "HR Business Partner",
  },
];

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB.");

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const demo of demoUsers) {
    const existing = await User.findOne({ email: demo.email });
    if (existing) {
      console.log(`Skipped (already exists): ${demo.email}`);
      continue;
    }
    await User.create({ ...demo, passwordHash });
    console.log(`Created: ${demo.email}`);
  }

  console.log(`\nAll demo accounts use the password: ${DEMO_PASSWORD}`);
  console.log("Log in at /login. Change/remove these accounts before any real rollout.");

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
