// [SERVER] /Users/personal/Desktop/Phozt-server/phozt-backend/src/model/courseModel.js
import mongoose from "mongoose";

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: "",
    },
    durationWeeks: {
      type: Number,
      default: 8,
    },
    mode: {
      type: String,
      default: "Online + Live",
    },
   features: {
  type: [String],
  default: [
    "Certificate"
  ],
},
    icon: {
      type: String,
      default: "Camera",
    },
    featured: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    enquireLink: {
      type: String,
      default: "",
    },
    detailsLink: {
      type: String,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Course = mongoose.model("Course", courseSchema);

export default Course;