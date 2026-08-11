import mongoose from 'mongoose';

const articleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    // Added 'subservice' — this is the category the Add Article
    // page's "Subservice Page" option now sends.
    pageCategory: {
      type: String,
      enum: ['home', 'service', 'local', 'subservice'],
      required: true,
    },

    // Only applicable to city/local-style pages. Not sent (and not
    // required) when pageCategory === 'subservice'.
    city: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'City',
      required: function () {
        return this.pageCategory !== 'subservice';
      },
    },

    pageVisibility: {
      type: String,
      trim: true,
      required: function () {
        return this.pageCategory !== 'subservice';
      },
    },

    // NEW — links this article to a SubService/package so it can be
    // rendered on that package's detail page (Articles section,
    // below Reviews). Required only when pageCategory === 'subservice'.
    //
    // ASSUMPTION: your SubService mongoose model is registered as
    // 'SubService' (mongoose.model('SubService', ...)). If it's
    // actually named something else, change the `ref` below to match
    // — otherwise .populate('subService') will silently fail later.
    subService: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubService',
      required: function () {
        return this.pageCategory === 'subservice';
      },
    },

    tags: [
      {
        type: String,
        trim: true,
      },
    ],

    featuredImages: [
      {
        type: String,
      },
    ],

    excerpt: {
      type: String,
      // maxlength: 300,
    },

    articleContent: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: ['published', 'pending'],
      default: 'pending',
    },
    views: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

export default mongoose.model('Article', articleSchema);