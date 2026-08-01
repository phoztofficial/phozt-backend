import express from "express";

import {
  getAllReviews,
  getReviewsByService,
  getReviewsByVendor,
  getFeaturedReviews,
  submitReview,
} from "../controller/reviews/reviewController.js";

const router = express.Router();

router.get("/all", getAllReviews);
router.get("/featured", getFeaturedReviews);
router.get("/service/:serviceId", getReviewsByService);
router.get("/vendor/:vendorId", getReviewsByVendor);
router.post("/submit", submitReview);

export default router;