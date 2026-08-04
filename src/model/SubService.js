// [SERVER] /Users/personal/Desktop/Phozt-server/phozt-backend/src/model/subServiceModel.js

import mongoose from "mongoose";

const subServiceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String },
    buttonTitle: { type: String },
    buttonUrl: { type: String },
    image: { type: String },

    // NEW FIELDS — power the stat cards in image 2
    category: { type: String, default: "CORPORATE" }, // "CORPORATE" | "WEDDING"
    eventCount: { type: String, default: "195+ Events" },
    duration: { type: String, default: "30-90 Days" },
    startingPrice: { type: String, default: "From 2.5L" },
    includedServices: [{ type: String }], // ["Photography", "Decoration", ...]
    rating: { type: Number, default: 4.9 },
    reviewsCount: { type: Number, default: 230 },

    navigationService: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NavigationService",
      required: true,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const SubService = mongoose.model("SubService", subServiceSchema);
export default SubService;