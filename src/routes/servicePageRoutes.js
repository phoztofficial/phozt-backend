// [SERVER] routes/servicePageRoutes.js

import express from "express";
import upload from "../middleware/upload.js";

import {
  createServicePage,
  getServicePageByBasicInfoSlug,
  getAllServicePages,
  getServicePageById,
  updateServicePage,
} from "../controller/pages/servicePageController.js";

const router = express.Router();

// =========================================================
// PUBLIC SERVICE PAGE BY SLUG
// =========================================================

router.get(
  "/slug/:slugUrl",
  getServicePageByBasicInfoSlug
);

// =========================================================
// GET ALL SERVICE PAGES
// =========================================================

router.get(
  "/",
  getAllServicePages
);

// =========================================================
// CREATE SERVICE PAGE
// =========================================================

router.post(
  "/",
  createServicePage
);

// =========================================================
// GET SERVICE PAGE BY ID
// =========================================================

router.get(
  "/:id",
  getServicePageById
);

// =========================================================
// UPDATE SERVICE PAGE
// =========================================================

router.put(
  "/:id",
  upload.any(),
  updateServicePage
);

// =========================================================
// TEMP SERVICE DATA API
// =========================================================

router.get(
  "/events/list",
  async (req, res) => {
    try {
      const services = [
        {
          id: "1",
          category: "CORPORATE",
          title: "Product Launch Events",
          description:
            "High-impact unveilings, media interactions, and experiential brand activations.",

          eventsCount: "195+ Events",

          timeline: "30-90 Days",

          startingPrice: "From 2.5L",

          includedServices: [
            "Photography",
            "Decoration",
            "Catering",
            "AV Systems",
          ],

          rating: 4.9,

          reviewCount: 230,
        },
      ];

      return res.status(200).json({
        success: true,
        data: services,
      });
    } catch (error) {
      console.error("Failed to fetch services:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch services",
      });
    }
  }
);

// =========================================================
// CREATE EVENT SERVICE
// =========================================================

router.post(
  "/events",
  async (req, res) => {
    try {
      const body = req.body;

      return res.status(201).json({
        success: true,
        message: "Service Created",
        data: body,
      });
    } catch (error) {
      console.error("Failed to save service:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to save service",
      });
    }
  }
);

export default router;