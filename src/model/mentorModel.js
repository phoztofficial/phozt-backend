// [SERVER] /Users/personal/Desktop/Phozt-server/phozt-backend/src/model/mentorModel.js
import mongoose from "mongoose";

const mentorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    initials: {
      type: String,
      default: "",
    },
    avatarUrl: {
      type: String,
      default: "",
    },
    role: {
      type: String,
      default: "",
    },
    rating: {
      type: Number,
      default: 4.5,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    isOnline: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Mentor = mongoose.model("Mentor", mentorSchema);

export default Mentor;