// [SERVER]
// /Users/personal/Desktop/phozt--server/phozt-backend/src/controller/articles/articleController.js

import Article from "../../model/articleModel.js";
import ArticleView from "../../model/articleViewModel.js";
import { uploadImageToCloudinary } from "../../config/cloudinaryUpload.js";
import mongoose from "mongoose";

/* =========================================================
   HELPERS
========================================================= */

const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

const normalizeTags = (tags) => {
  if (Array.isArray(tags)) {
    return tags
      .map((tag) => String(tag).trim())
      .filter(Boolean);
  }

  if (typeof tags === "string") {
    return tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
  }

  return [];
};

const getUploadedImageUrls = async (files = [], pageCategory = "general") => {
  const imageUrls = [];

  if (!Array.isArray(files) || files.length === 0) {
    return imageUrls;
  }

  for (const file of files) {
    const result = await uploadImageToCloudinary(
      file.buffer,
      `articles/${pageCategory}`,
    );

    if (result?.secure_url) {
      imageUrls.push(result.secure_url);
    }
  }

  return imageUrls;
};

/* =========================================================
   CREATE ARTICLE
========================================================= */

export const createArticle = async (req, res) => {
  try {
    console.log("========================================");
    console.log("CREATE ARTICLE");
    console.log("BODY:", req.body);
    console.log(
      "FILES:",
      req.files?.length || 0,
    );
    console.log("========================================");

   const {
  title,
  pageCategory,
  city,
  pageVisibility,
  subService,
  subServiceId,
  packageId,
  tags,
  articleContent,
  excerpt,
  status,
} = req.body;

// Accept any of these names from the frontend.
// `subService` is the final canonical field.
const selectedSubService =
  subService ||
  subServiceId ||
  packageId ||
  null;

    /* -------------------------------------------------------
       BASIC VALIDATION
    ------------------------------------------------------- */

    const cleanTitle =
      typeof title === "string"
        ? title.trim()
        : "";

    const cleanPageCategory =
      typeof pageCategory === "string"
        ? pageCategory.trim().toLowerCase()
        : "";

    const cleanArticleContent =
      typeof articleContent === "string"
        ? articleContent.trim()
        : "";

    if (!cleanTitle) {
      return res.status(400).json({
        success: false,
        message: "Title is required",
        field: "title",
      });
    }

    if (!cleanPageCategory) {
      return res.status(400).json({
        success: false,
        message: "Page category is required",
        field: "pageCategory",
      });
    }

    if (!cleanArticleContent) {
      return res.status(400).json({
        success: false,
        message: "Article content is required",
        field: "articleContent",
      });
    }

    /* -------------------------------------------------------
       VALID PAGE CATEGORIES
    ------------------------------------------------------- */

    const allowedPageCategories = [
      "home",
      "service",
      "subservice",
      "city",
      "general",
      "other",
    ];

    if (!allowedPageCategories.includes(cleanPageCategory)) {
      return res.status(400).json({
        success: false,
        message: `Invalid page category: ${cleanPageCategory}`,
        allowedCategories: allowedPageCategories,
      });
    }

/* -------------------------------------------------------
   SUBSERVICE VALIDATION
------------------------------------------------------- */

let validSubService = undefined;

if (pageCategory === "subservice") {
  if (!selectedSubService) {
    return res.status(400).json({
      success: false,
      message: "SubService is required for subservice articles",
      field: "subService",
    });
  }

  if (!mongoose.Types.ObjectId.isValid(selectedSubService)) {
    return res.status(400).json({
      success: false,
      message: "Invalid SubService ID",
      field: "subService",
    });
  }

  validSubService = selectedSubService;
}

    /* -------------------------------------------------------
       CITY / PAGE VISIBILITY
    ------------------------------------------------------- */

    let validCity = undefined;

    if (city) {
      if (!isValidObjectId(city)) {
        return res.status(400).json({
          success: false,
          message: "Invalid city ID",
          field: "city",
        });
      }

      validCity = city;
    }

    if (cleanPageCategory !== "subservice") {
      if (!pageVisibility) {
        return res.status(400).json({
          success: false,
          message: "Page visibility is required",
          field: "pageVisibility",
        });
      }
    }

    /* -------------------------------------------------------
       UPLOAD FEATURED IMAGES
    ------------------------------------------------------- */

    const imageUrls = await getUploadedImageUrls(
      req.files,
      cleanPageCategory,
    );

    /* -------------------------------------------------------
       FORMAT TAGS
    ------------------------------------------------------- */

    const formattedTags = normalizeTags(tags);

    /* -------------------------------------------------------
       CREATE ARTICLE DATA
    ------------------------------------------------------- */

    const articleData = {
      title: cleanTitle,

      pageCategory: cleanPageCategory,

      tags: formattedTags,

      featuredImages: imageUrls,

      articleContent: cleanArticleContent,

      excerpt:
        typeof excerpt === "string"
          ? excerpt.trim()
          : excerpt || "",

      status:
        typeof status === "string" && status.trim()
          ? status.trim().toLowerCase()
          : "pending",

      views: 0,
    };

    /* -------------------------------------------------------
       NORMAL ARTICLE
    ------------------------------------------------------- */

    if (cleanPageCategory !== "subservice") {
      if (validCity) {
        articleData.city = validCity;
      }

      articleData.pageVisibility = pageVisibility;
    }

    /* -------------------------------------------------------
       SUBSERVICE ARTICLE
    ------------------------------------------------------- */

    if (cleanPageCategory === "subservice") {
      articleData.subService = validSubService;

      /*
       * Make sure these are NOT attached to subservice articles.
       */
      articleData.city = undefined;
      articleData.pageVisibility = undefined;
    }

    /* -------------------------------------------------------
       SAVE
    ------------------------------------------------------- */

    console.log("ARTICLE DATA TO SAVE:");
    console.log(articleData);

    const article = await Article.create(articleData);

    /* -------------------------------------------------------
       POPULATE RESPONSE
    ------------------------------------------------------- */

    const populatedArticle = await Article.findById(article._id)
      .populate("city", "cityName")
      .populate("subService");

    /* -------------------------------------------------------
       RESPONSE
    ------------------------------------------------------- */

    return res.status(201).json({
      success: true,
      message: "Article created successfully",
      article: populatedArticle,
    });
  } catch (error) {
    console.error("========================================");
    console.error("CREATE ARTICLE ERROR");
    console.error(error);
    console.error("========================================");

    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/* =========================================================
   GET ALL ARTICLES
========================================================= */

export const getAllArticles = async (req, res) => {
  try {
    const articles = await Article.find()
      .populate("city", "cityName")
      .populate("subService")
      .sort({
        createdAt: -1,
        _id: -1,
      });

    return res.status(200).json({
      success: true,
      count: articles.length,
      articles,
    });
  } catch (error) {
    console.error("Get all articles error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================================
   GET PUBLIC ARTICLES
========================================================= */

export const getPublicArticles = async (req, res) => {
  try {
    res.setHeader(
      "Cache-Control",
      "no-cache, must-revalidate",
    );

    const {
      city,
      pageCategory,
      pageVisibility,
      status,
      limit = 30,
    } = req.query;

    const filter = {};

    /*
     * Public endpoint defaults to published articles.
     */
    filter.status = status || "published";

    /* -------------------------------------------------------
       CITY
    ------------------------------------------------------- */

    if (city) {
      if (!isValidObjectId(city)) {
        return res.status(400).json({
          success: false,
          message: "Invalid city ID",
        });
      }

      filter.city = city;
    }

    /* -------------------------------------------------------
       PAGE CATEGORY
    ------------------------------------------------------- */

    if (pageCategory) {
      filter.pageCategory = pageCategory;
    }

    /* -------------------------------------------------------
       PAGE VISIBILITY
    ------------------------------------------------------- */

    if (pageVisibility) {
      filter.pageVisibility = pageVisibility;
    }

    /* -------------------------------------------------------
       LIMIT
    ------------------------------------------------------- */

    const safeLimit = Math.min(
      Math.max(
        Number.parseInt(limit, 10) || 30,
        1,
      ),
      100,
    );

    const articles = await Article.find(filter)
      .populate("city", "cityName")
      .populate("subService")
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .limit(safeLimit)
      .lean();

    return res.status(200).json({
      success: true,
      count: articles.length,
      articles,
      data: articles,
    });
  } catch (error) {
    console.error(
      "Get public articles error:",
      error,
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================================
   GET PUBLIC ARTICLES BY SUBSERVICE
========================================================= */

export const getPublicArticlesBySubService = async (
  req,
  res,
) => {
  try {
    res.setHeader(
      "Cache-Control",
      "no-cache, must-revalidate",
    );

    const { subServiceId } = req.params;

    console.log(
      "Fetching articles for subservice:",
      subServiceId,
    );

    /* -------------------------------------------------------
       VALIDATE ID
    ------------------------------------------------------- */

    if (!isValidObjectId(subServiceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid SubService ID",
      });
    }

    /* -------------------------------------------------------
       FIND PUBLISHED SUBSERVICE ARTICLES
    ------------------------------------------------------- */

    const articles = await Article.find({
      subService: subServiceId,
      pageCategory: "subservice",
      status: "published",
    })
      .populate("subService")
      .populate("city", "cityName")
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .lean();

    console.log(
      `Found ${articles.length} articles for subservice ${subServiceId}`,
    );

    /* -------------------------------------------------------
       RESPONSE
    ------------------------------------------------------- */

    return res.status(200).json({
      success: true,
      count: articles.length,
      data: articles,
      articles,
    });
  } catch (error) {
    console.error(
      "Get public articles by subservice error:",
      error,
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================================
   GET PUBLIC SINGLE ARTICLE
========================================================= */

export const getPublicArticle = async (req, res) => {
  try {
    res.setHeader(
      "Cache-Control",
      "no-cache, must-revalidate",
    );

    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid article ID",
      });
    }

    const article = await Article.findOne({
      _id: id,
      status: "published",
    })
      .populate("city", "cityName")
      .populate("subService");

    if (!article) {
      return res.status(404).json({
        success: false,
        message: "Article not found",
      });
    }

    return res.status(200).json({
      success: true,
      article,
    });
  } catch (error) {
    console.error(
      "Get public article error:",
      error,
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================================
   GET SINGLE ARTICLE - ADMIN
========================================================= */

export const getSingleArticle = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid article ID",
      });
    }

    const article = await Article.findById(id)
      .populate("city", "cityName")
      .populate("subService");

    if (!article) {
      return res.status(404).json({
        success: false,
        message: "Article not found",
      });
    }

    return res.status(200).json({
      success: true,
      article,
    });
  } catch (error) {
    console.error(
      "Get single article error:",
      error,
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================================
   UPDATE ARTICLE
========================================================= */

export const updateArticle = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid article ID",
      });
    }

    const article = await Article.findById(id);

    if (!article) {
      return res.status(404).json({
        success: false,
        message: "Article not found",
      });
    }

    /* -------------------------------------------------------
       PAGE CATEGORY
    ------------------------------------------------------- */

    const pageCategory =
      typeof req.body.pageCategory === "string" &&
      req.body.pageCategory.trim()
        ? req.body.pageCategory
            .trim()
            .toLowerCase()
        : article.pageCategory;

    /* -------------------------------------------------------
       TITLE
    ------------------------------------------------------- */

    if (req.body.title !== undefined) {
      const cleanTitle =
        typeof req.body.title === "string"
          ? req.body.title.trim()
          : "";

      if (!cleanTitle) {
        return res.status(400).json({
          success: false,
          message: "Title is required",
        });
      }

      article.title = cleanTitle;
    }

    /* -------------------------------------------------------
       ARTICLE CONTENT
    ------------------------------------------------------- */

    if (req.body.articleContent !== undefined) {
      const cleanContent =
        typeof req.body.articleContent === "string"
          ? req.body.articleContent.trim()
          : "";

      if (!cleanContent) {
        return res.status(400).json({
          success: false,
          message: "Article content is required",
        });
      }

      article.articleContent = cleanContent;
    }

    /* -------------------------------------------------------
       PAGE CATEGORY
    ------------------------------------------------------- */

    article.pageCategory = pageCategory;

    /* -------------------------------------------------------
       EXCERPT
    ------------------------------------------------------- */

    if (req.body.excerpt !== undefined) {
      article.excerpt =
        typeof req.body.excerpt === "string"
          ? req.body.excerpt.trim()
          : req.body.excerpt;
    }

    /* -------------------------------------------------------
       STATUS
    ------------------------------------------------------- */

    if (req.body.status !== undefined) {
      article.status =
        typeof req.body.status === "string"
          ? req.body.status.trim().toLowerCase()
          : req.body.status;
    }

    /* -------------------------------------------------------
       TAGS
    ------------------------------------------------------- */

    if (req.body.tags !== undefined) {
      article.tags = normalizeTags(req.body.tags);
    }

    /* -------------------------------------------------------
       SUBSERVICE ARTICLE
    ------------------------------------------------------- */

    if (pageCategory === "subservice") {
      const selectedSubService =
        req.body.subService ||
        article.subService;

      if (!selectedSubService) {
        return res.status(400).json({
          success: false,
          message:
            "SubService is required for subservice articles",
        });
      }

      if (!isValidObjectId(selectedSubService)) {
        return res.status(400).json({
          success: false,
          message: "Invalid SubService ID",
        });
      }

      article.subService = selectedSubService;

      /*
       * Clear fields that don't belong to subservice articles.
       */
      article.city = undefined;
      article.pageVisibility = undefined;
    } else {
      /* -----------------------------------------------------
         NORMAL ARTICLE
      ----------------------------------------------------- */

      if (req.body.city !== undefined) {
        if (
          req.body.city &&
          !isValidObjectId(req.body.city)
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid city ID",
          });
        }

        article.city =
          req.body.city || undefined;
      }

      if (req.body.pageVisibility !== undefined) {
        article.pageVisibility =
          req.body.pageVisibility;
      }

      article.subService = undefined;
    }

    /* -------------------------------------------------------
       UPLOAD NEW IMAGES
    ------------------------------------------------------- */

    if (
      Array.isArray(req.files) &&
      req.files.length > 0
    ) {
      article.featuredImages =
        await getUploadedImageUrls(
          req.files,
          pageCategory,
        );
    }

    /* -------------------------------------------------------
       SAVE
    ------------------------------------------------------- */

    await article.save();

    const updatedArticle =
      await Article.findById(article._id)
        .populate("city", "cityName")
        .populate("subService");

    return res.status(200).json({
      success: true,
      message: "Article updated successfully",
      article: updatedArticle,
    });
  } catch (error) {
    console.error(
      "Update article error:",
      error,
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================================
   DELETE ARTICLE
========================================================= */

export const deleteArticle = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid article ID",
      });
    }

    const article =
      await Article.findByIdAndDelete(id);

    if (!article) {
      return res.status(404).json({
        success: false,
        message: "Article not found",
      });
    }

    /* -------------------------------------------------------
       DELETE ARTICLE VIEWS
    ------------------------------------------------------- */

    try {
      await ArticleView.deleteMany({
        article: article._id,
      });
    } catch (cleanupError) {
      console.error(
        "Article view cleanup error:",
        cleanupError,
      );
    }

    return res.status(200).json({
      success: true,
      message: "Article deleted successfully",
    });
  } catch (error) {
    console.error(
      "Delete article error:",
      error,
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================================
   GET TOTAL ARTICLES COUNT
========================================================= */

export const getArticleCount = async (req, res) => {
  try {
    const {
      status,
      pageCategory,
      city,
    } = req.query;

    const filter = {};

    if (status) {
      filter.status = status;
    }

    if (pageCategory) {
      filter.pageCategory = pageCategory;
    }

    if (city) {
      if (!isValidObjectId(city)) {
        return res.status(400).json({
          success: false,
          message: "Invalid city ID",
        });
      }

      filter.city = city;
    }

    const totalCount =
      await Article.countDocuments(filter);

    return res.status(200).json({
      success: true,
      totalArticles: totalCount,
    });
  } catch (error) {
    console.error(
      "Get article count error:",
      error,
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================================
   GET PUBLISHED ARTICLES COUNT
========================================================= */

export const getPublishedArticleCount = async (
  req,
  res,
) => {
  try {
    const totalCount =
      await Article.countDocuments({
        status: "published",
      });

    return res.status(200).json({
      success: true,
      publishedArticles: totalCount,
    });
  } catch (error) {
    console.error(
      "Get published article count error:",
      error,
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================================
   GET PENDING ARTICLES COUNT
========================================================= */

export const getPendingArticleCount = async (
  req,
  res,
) => {
  try {
    const totalCount =
      await Article.countDocuments({
        status: "pending",
      });

    return res.status(200).json({
      success: true,
      pendingArticles: totalCount,
    });
  } catch (error) {
    console.error(
      "Get pending article count error:",
      error,
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================================
   ADD ARTICLE VIEW
========================================================= */

export const addArticleView = async (req, res) => {
  try {
    const articleId = req.params.id;

    if (!isValidObjectId(articleId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid article ID",
      });
    }

    const forwardedFor =
      req.headers["x-forwarded-for"];

    const ip =
      forwardedFor?.split(",")[0]?.trim() ||
      req.socket.remoteAddress ||
      "unknown";

    const userAgent =
      req.headers["user-agent"] || "";

    const existingView =
      await ArticleView.findOne({
        article: articleId,
        ip,
      });

    if (!existingView) {
      await ArticleView.create({
        article: articleId,
        ip,
        userAgent,
      });

      await Article.findByIdAndUpdate(
        articleId,
        {
          $inc: {
            views: 1,
          },
        },
      );
    }

    return res.status(200).json({
      success: true,
    });
  } catch (error) {
    /*
     * Duplicate view is okay.
     */
    if (error.code === 11000) {
      return res.status(200).json({
        success: true,
      });
    }

    console.error(
      "Add article view error:",
      error,
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================================================
   GET TOTAL VIEWS
========================================================= */

export const getTotalViews = async (req, res) => {
  try {
    const result = await Article.aggregate([
      {
        $group: {
          _id: null,
          totalViews: {
            $sum: {
              $ifNull: ["$views", 0],
            },
          },
        },
      },
    ]);

    const totalViews =
      result[0]?.totalViews || 0;

    return res.status(200).json({
      success: true,
      totalViews,
    });
  } catch (error) {
    console.error(
      "Get total views error:",
      error,
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};