import mongoose from "mongoose";

const subServiceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      default: "GENERAL",
    },

    description: {
      type: String,
      default: "",
    },

    eventCount: {
      type: String,
      default: "",
    },

    duration: {
      type: String,
      default: "",
    },

    startingPrice: {
      type: String,
      default: "",
    },

    includedServices: [
      {
        type: String,
      },
    ],

    image: {
      type: String,
      default: "",
    },

    buttonTitle: {
      type: String,
      default: "Explore Packages",
    },

    buttonUrl: {
      type: String,
      default: "",
    },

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
  {
    timestamps: true,
  }
);

export default mongoose.model(
  "SubService",
  subServiceSchema
);