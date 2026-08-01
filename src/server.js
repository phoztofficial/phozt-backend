// [SERVER] /Users/personal/Desktop/Phozt-server/phozt-backend/src/server.js
import express from "express";
import dotenv from "dotenv";
import mongoose from "mongoose";
import cors from "cors";
import compression from "compression";
import faqRoutes from "./routes/faq.js";
import reviewRoutes from "./routes/reviews.js";

import adminRoutes from "./routes/admin.js";
import vendorRoutes from "./routes/vendor.js";
import headerRoutes from "./routes/header.js";
import navigationRoutes from "./routes/navigation.js";
import footerRoutes from "./routes/footer.js";
import citiesRoutes from "./routes/cities.js";
import pagesRoutes from "./routes/pages.js";
import publicRoutes from "./routes/publicLeads.js";
import articleRoutes from "./routes/articles.js";
import sitemapRouter from "./routes/sitemap.js";
import courseRoutes from "./routes/course.js";
import mentorRoutes from "./routes/mentor.js";

dotenv.config();

const app = express();

/* ============================
   CORS
============================ */
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:5173",
      "http://localhost:5174",

      "https://phozt.com",
      "https://www.phozt.com",
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

/* ============================
   Compression
============================ */
app.use(
  compression({
    threshold: 1024,
    level: 6,
  })
);

/* ============================
   Body Parser
============================ */
app.use(express.json());

/* ============================
   Request Logger (Debug)
============================ */
app.use((req, res, next) => {
  console.log(`${req.method} ${req.originalUrl}`);
  next();
});

/* ============================
   Cache Headers
============================ */
app.use((req, res, next) => {
  if (req.method === "GET" || req.method === "HEAD") {
    if (/\.(js|css|png|jpg|jpeg|gif|webp|avif|svg|ico|woff2?)$/i.test(req.path)) {
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    } else if (
      req.headers.authorization ||
      req.path.startsWith("/api/admin/")
    ) {
      res.setHeader("Cache-Control", "no-store");
    } else if (req.path.startsWith("/api/")) {
      res.setHeader(
        "Cache-Control",
        "public, max-age=60, stale-while-revalidate=120"
      );
    }
  }

  next();
});

/* ============================
   Routes
============================ */
app.use("/api/admin", adminRoutes);
app.use("/api/vendor", vendorRoutes);
app.use("/api/header", headerRoutes);
app.use("/api/navigation", navigationRoutes);
app.use("/api/footer", footerRoutes);
app.use("/api/cities", citiesRoutes);
app.use("/api/pages", pagesRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/articles", articleRoutes);
app.use("/api", sitemapRouter);
app.use("/api/course", courseRoutes);
app.use("/api/mentor", mentorRoutes);
app.use("/api/faq", faqRoutes);
app.use("/api/reviews", reviewRoutes);

/* ============================
   Test Route
============================ */
app.get("/", (req, res) => {
  res.send("Server is running...");
});

/* ============================
   Process-level safety nets
============================ */
process.on("uncaughtException", (error) => {
  console.error("UNCAUGHT EXCEPTION:", error);
});

process.on("unhandledRejection", (error) => {
  console.error("UNHANDLED REJECTION:", error);
});

/* ============================
   MongoDB + Server Start
   (server only starts accepting traffic
    once MongoDB is actually connected —
    prevents requests from hanging forever
    on a buffered/pending connection)
============================ */
const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 8000,
    socketTimeoutMS: 45000,
  })
  .then(() => {
    console.log("✅ MongoDB connected");
    app.listen(PORT, () => console.log(`Server running on ${PORT}`));
  })
  .catch((err) => {
    console.error("❌ MongoDB Error:", err);
    process.exit(1);
  });