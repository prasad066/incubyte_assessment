import "../src/config/load-env.js";
import bcrypt from "bcryptjs";
import { createDatabase } from "../src/config/db.js";
const {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  ADMIN_NAME = "Eventora Admin",
} = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  console.error(
    "Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) before running.",
  );
  process.exit(1);
}
const db = createDatabase();
const email = ADMIN_EMAIL.trim().toLowerCase();
if (db.prepare("SELECT 1 FROM users WHERE email=?").get(email)) {
  console.error("This email is already registered.");
  process.exitCode = 1;
} else {
  db.prepare(
    "INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,'admin')",
  ).run(ADMIN_NAME, email, await bcrypt.hash(ADMIN_PASSWORD, 12));
  console.log("Admin created.");
}
db.close();
