import Article from '../../model/articleModel.js';
import { uploadImageToCloudinary } from '../../config/cloudinaryUpload.js';
import ArticleView from '../../model/articleViewModel.js';
import mongoose from 'mongoose';

//Create
export const createArticle = async (req, res) => {
  try {
    const {
      title,
      pageCategory,
      city,
      pageVisibility,
      tags,
      articleContent,
      excerpt,
      status,
    } = req.body;

    if (!title || !pageCategory || !pageVisibility || !articleContent) {
      return res.status(400).json({ message: 'Required fields missing' });
    }

    let imageUrls = [];

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const result = await uploadImageToCloudinary(
          file.buffer,
          `articles/${pageCategory}`,
        );
        imageUrls.push(result.secure_url);
      }
    }

    const formattedTags = Array.isArray(tags)
      ? tags
      : typeof tags === 'string'
        ? tags.split(',').map((t) => t.trim())
        : [];

    const article = await Article.create({
      title,
      pageCategory,
      city,
      pageVisibility,
      tags: formattedTags,
      featuredImages: imageUrls,
      articleContent,
      excerpt,
      status,
    });

    res.status(201).json({
      success: true,
      message: 'Article created successfully',
      article,
    });
  } catch (error) {
    console.error('Create article error:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message,
    });
  }
};

//Get all
export const getAllArticles = async (req, res) => {
  try {
    const articles = await Article.find()
      .populate('city', 'cityName')
      .sort({ createdAt: -1, _id: -1 });

    res.status(200).json({
      success: true,
      count: articles.length,
      articles,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Public listing: only published articles, filtered and sorted on the server.
export const getPublicArticles = async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    const { city, pageCategory, pageVisibility, limit = 30 } = req.query;
    const filter = { status: 'published' };

    if (city) {
      if (!mongoose.Types.ObjectId.isValid(city)) {
        return res.status(400).json({ success: false, message: 'Invalid city ID' });
      }
      filter.city = city;
    }
    if (pageCategory) filter.pageCategory = pageCategory;
    if (pageVisibility) filter.pageVisibility = pageVisibility;

    const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 30, 1), 100);
    const articles = await Article.find(filter)
      .populate('city', 'cityName')
      .sort({ createdAt: -1, _id: -1 })
      .limit(safeLimit)
      .lean();

    res.status(200).json({
      success: true,
      count: articles.length,
      articles,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPublicArticle = async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid article ID' });
    }

    const article = await Article.findOne({
      _id: req.params.id,
      status: 'published',
    }).populate('city', 'cityName');

    if (!article) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }

    res.status(200).json({ success: true, article });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//Get single
export const getSingleArticle = async (req, res) => {
  try {
    const article = await Article.findById(req.params.id).populate(
      'city',
      'cityName',
    );

    if (!article) {
      return res.status(404).json({ message: 'Article not found' });
    }

    res.status(200).json({ success: true, article });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//Update
export const updateArticle = async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);

    if (!article) {
      return res.status(404).json({ message: 'Article not found' });
    }

    let imageUrls = article.featuredImages;

    if (req.files && req.files.length > 0) {
      imageUrls = [];
      for (const file of req.files) {
        const result = await uploadImageToCloudinary(
          file.buffer,
          `articles/${article.pageCategory}`,
        );
        imageUrls.push(result.secure_url);
      }
    }

    Object.assign(article, {
      ...req.body,
      tags: Array.isArray(req.body.tags)
        ? req.body.tags
        : typeof req.body.tags === 'string'
          ? req.body.tags.split(',').map((t) => t.trim())
          : article.tags,
      featuredImages: imageUrls,
    });

    await article.save();

    res.status(200).json({
      success: true,
      message: 'Article updated successfully',
      article,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//Delete
export const deleteArticle = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid article ID' });
    }

    const article = await Article.findByIdAndDelete(req.params.id);

    if (!article) {
      return res.status(404).json({ message: 'Article not found' });
    }

    try {
      await ArticleView.deleteMany({ article: article._id });
    } catch (cleanupError) {
      // The article is already deleted; stale analytics must not turn the
      // successful primary operation into a misleading failure response.
      console.error('Article view cleanup error:', cleanupError);
    }

    res.status(200).json({
      success: true,
      message: 'Article deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//Get total articles count
export const getArticleCount = async (req, res) => {
  try {
    const { status, pageCategory, city } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (pageCategory) filter.pageCategory = pageCategory;
    if (city) filter.city = city;

    const totalCount = await Article.countDocuments(filter);

    res.status(200).json({
      success: true,
      totalArticles: totalCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//Get published articles count
export const getPublishedArticleCount = async (req, res) => {
  try {
    const totalCount = await Article.countDocuments({
      status: 'published',
    });

    res.status(200).json({
      success: true,
      publishedArticles: totalCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//Get pending articles count (draft)
export const getPendingArticleCount = async (req, res) => {
  try {
    const totalCount = await Article.countDocuments({
      status: 'pending',
    });

    res.status(200).json({
      success: true,
      pendingArticles: totalCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const addArticleView = async (req, res) => {
  try {
    const articleId = req.params.id;

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

    const userAgent = req.headers['user-agent'];

    // Check if already viewed
    const existingView = await ArticleView.findOne({
      article: articleId,
      ip,
    });

    if (!existingView) {
      await ArticleView.create({
        article: articleId,
        ip,
        userAgent,
      });

      // Increment view count
      await Article.findByIdAndUpdate(articleId, {
        $inc: { views: 1 },
      });
    }

    res.status(200).json({ success: true });
  } catch (error) {
    // Ignore duplicate error
    if (error.code === 11000) {
      return res.status(200).json({ success: true });
    }

    res.status(500).json({ message: error.message });
  }
};

export const getTotalViews = async (req, res) => {
  try {
    const result = await Article.aggregate([
      {
        $group: {
          _id: null,
          totalViews: { $sum: '$views' },
        },
      },
    ]);

    const totalViews = result[0]?.totalViews || 0;

    res.json({ totalViews });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
