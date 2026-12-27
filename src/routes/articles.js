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
 * GET /articles/public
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
 * GET /articles/by-subservice/:subServiceId
 */
router.get(
  "/by-subservice/:subServiceId",
  getPublicArticlesBySubService,
);

/*
 * GET /articles/public/:id
 */
router.get(
  "/public/:id",
  getPublicArticle,
);

/* =========================================================
   ARTICLE VIEWS
========================================================= */

/*
 * POST /articles/:id/view
 */
router.post(
  "/:id/view",
  addArticleView,
);

/* =========================================================
   ADMIN / MANAGEMENT
========================================================= */

/*
 * GET /articles/count
 */
router.get(
  "/count",
  getArticleCount,
);

/*
 * GET /articles/count/published
 */
router.get(
  "/count/published",
  getPublishedArticleCount,
);

/*
 * GET /articles/count/pending
 */
router.get(
  "/count/pending",
  getPendingArticleCount,
);

/*
 * GET /articles/views/total
 */
router.get(
  "/views/total",
  getTotalViews,
);

/*
 * GET /articles
 */
router.get(
  "/",
  getAllArticles,
);

/*
 * GET /articles/:id
 */
router.get(
  "/:id",
  getSingleArticle,
);

/*
 * POST /articles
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
 * PUT /articles/:id
 */
router.put(
  "/:id",
  upload.array("featuredImages", 10),
  updateArticle,
);

/*
 * DELETE /articles/:id
 */
router.delete(
  "/:id",
  deleteArticle,
);

export default router; 