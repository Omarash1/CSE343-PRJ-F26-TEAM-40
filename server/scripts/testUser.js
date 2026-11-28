import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import User from "../src/models/User.js";

await connectDB();
await User.init();

// remove leftovers from earlier tests
await User.deleteMany({ username: { $in: ["test_user", "google_guy"] } });

// 1. save a normal user
const user = await User.create({
  username: "test_user",
  email: "TEST@Example.com",
  password: "fake-hash-for-now",
});
console.log("1. Saved user. Email became:", user.email);

// 2. read it back: password should be hidden
const found = await User.findById(user._id);
console.log("2. Password hidden?", found.password === undefined);

// 3. same username again: should fail
try {
  await User.create({ username: "test_user", email: "other@example.com", password: "x" });
} catch (err) {
  console.log("3. Duplicate username blocked?", err.code === 11000);
}

// 4. username with spaces and "!": should fail
try {
  await User.create({ username: "bad name!", email: "bad@example.com", password: "x" });
} catch (err) {
  console.log("4. Invalid username blocked?", err.name === "ValidationError");
}

// 5. Google user with no password: should work
const googleUser = await User.create({ username: "google_guy", email: "g@example.com", googleId: "123" });
console.log("5. Google user saved without password?", Boolean(googleUser._id));

await mongoose.disconnect();
console.log("Done. Check Atlas -> Data Explorer -> reddit-clone -> users");