import express from "express";
import {
  addArticleView,
  getPublicArticle,
  getPublicArticles,
} from "../controller/articles/articleController.js";

const router = express.Router();

router.get("/public", getPublicArticles);

router.get("/:id", getPublicArticle);

router.post("/:id/view", addArticleView);

export default router;