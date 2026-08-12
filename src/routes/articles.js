// [SERVER]
// /Users/personal/Desktop/phozt--server/phozt-backend/src/routes/articles.js

import express from "express";

import {
  createArticle,
  getAllArticles,
  getPublicArticles,
  getPublicArticlesBySubService,
  getPublicArticle,
  getSingleArticle,
  updateArticle,
  deleteArticle,
  getArticleCount,
  getPublishedArticleCount,
  getPendingArticleCount,
  addArticleView,
  getTotalViews,
} from "../controller/articles/articleController.js";

import multer from "multer";

const router = express.Router();

/* =========================================================
   MULTER
========================================================= */

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 10,
  },
});

/* =========================================================
   PUBLIC ARTICLES
========================================================= */

/*
 * GET /api/articles/public
 */
router.get(
  "/public",
  getPublicArticles,
);

/*
 * IMPORTANT:
 *
 * This route MUST appear before:
 *
 * /:id
 *
 * otherwise "by-subservice" can be interpreted as an ID.
 *
 * GET /api/articles/by-subservice/:subServiceId
 */
router.get(
  "/by-subservice/:subServiceId",
  getPublicArticlesBySubService,
);

/*
 * GET /api/articles/public/:id
 */
router.get(
  "/public/:id",
  getPublicArticle,
);

/* =========================================================
   ARTICLE VIEWS
========================================================= */

/*
 * POST /api/articles/:id/view
 */
router.post(
  "/:id/view",
  addArticleView,
);

/* =========================================================
   ADMIN / MANAGEMENT
========================================================= */

/*
 * GET /api/articles/count
 */
router.get(
  "/count",
  getArticleCount,
);

/*
 * GET /api/articles/count/published
 */
router.get(
  "/count/published",
  getPublishedArticleCount,
);

/*
 * GET /api/articles/count/pending
 */
router.get(
  "/count/pending",
  getPendingArticleCount,
);

/*
 * GET /api/articles/views/total
 */
router.get(
  "/views/total",
  getTotalViews,
);

/*
 * GET /api/articles
 */
router.get(
  "/",
  getAllArticles,
);

/*
 * GET /api/articles/:id
 */
router.get(
  "/:id",
  getSingleArticle,
);

/*
 * POST /api/articles
 *
 * Supports:
 * - title
 * - pageCategory
 * - subService
 * - city
 * - pageVisibility
 * - tags
 * - articleContent
 * - excerpt
 * - status
 * - featured images
 */
router.post(
  "/",
  upload.array("featuredImages", 10),
  createArticle,
);

/*
 * PUT /api/articles/:id
 */
router.put(
  "/:id",
  upload.array("featuredImages", 10),
  updateArticle,
);

/*
 * DELETE /api/articles/:id
 */
router.delete(
  "/:id",
  deleteArticle,
);

export default router; 