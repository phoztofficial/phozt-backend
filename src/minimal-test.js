// Quick MongoDB connectivity check.
// Usage: node src/minimal-test.js   (reads MONGO_URI from .env)

import mongoose from "mongoose";
import dns from "dns";
import { env } from "./config/env.js";

console.log("Node version:", process.version);
console.log("DNS servers:", dns.getServers());

mongoose
  .connect(env.MONGO_URI, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 10000,
  })
  .then(() => console.log("Connected"))
  .catch((err) => {
    console.error("Error name:", err.name);
    console.error("Error code:", err.code);
    console.error("Error message:", err.message);
    console.error("Full error:", err);
  });
