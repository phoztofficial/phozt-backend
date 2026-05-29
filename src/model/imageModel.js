// models/ImageModel.js
import mongoose from 'mongoose';

const imageSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true,
  },
  originalName: {
    type: String,
    required: true,
  },
  mimeType: {
    type: String,
    required: true,
  },
  size: {
    type: Number,
    required: true,
  },
  data: {
    type: Buffer,
    required: true,
  },
  base64: {
    type: String,
    required: true,
  },
  folder: {
    type: String,
    default: 'general',
    enum: ['general', 'header', 'logo', 'action', 'navigation', 'subservice', 'footer', 'banner'],
  },
  altText: {
    type: String,
    default: '',
  },
  title: {
    type: String,
    default: '',
  },
  isActive: {
    type: Boolean,
    default: false,
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  dimensions: {
    width: Number,
    height: Number,
  },
  tags: [String],
}, {
  timestamps: true,
});

// Virtual for image URL
imageSchema.virtual('url').get(function() {
  // Return base64 data URL for frontend
  return `data:${this.mimeType};base64,${this.base64}`;
});

// Index for faster queries
imageSchema.index({ folder: 1, createdAt: -1 });
imageSchema.index({ folder: 1, isActive: 1 });
imageSchema.index({ tags: 1 });

const Image = mongoose.model('Image', imageSchema);

export default Image;