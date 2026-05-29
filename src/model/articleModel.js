import mongoose from 'mongoose';

const articleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    pageCategory: {
      type: String,
      enum: ['home', 'service', 'local'],
      required: true,
    },
    city: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'City',
      required: true,
    },

    pageVisibility: {
      type: String,
      trim: true,
      required: true,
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
