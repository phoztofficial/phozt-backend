import mongoose from 'mongoose';

const articleViewSchema = new mongoose.Schema(
  {
    article: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Article',
      required: true,
    },

    ip: {
      type: String,
      required: true,
    },

    userAgent: String,
  },
  { timestamps: true },
);

//  Prevent duplicate views from same IP
articleViewSchema.index({ article: 1, ip: 1 }, { unique: true });

export default mongoose.model('ArticleView', articleViewSchema);
