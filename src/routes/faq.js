import express from "express";
import { adminAuth } from "../middleware/adminAuth.js";

import {
  createFAQ,
  getAllFAQs,
  updateFAQ,
  deleteFAQ,
  getPublicAllFAQs,
  getPublicFAQsByCategory,
  getPublicFAQCategories,
} from "../controller/faq/faqController.js";

const router = express.Router();

/* ---------------- Admin routes ---------------- */
router.post("/create", adminAuth, createFAQ);
router.get("/admin-all", adminAuth, getAllFAQs);
router.put("/update/:id", adminAuth, updateFAQ);
router.delete("/delete/:id", adminAuth, deleteFAQ);

/* ---------------- Public routes ---------------- */
router.get("/all", getPublicAllFAQs);
router.get("/categories", getPublicFAQCategories);
router.get("/category/:category", getPublicFAQsByCategory);

export default router;