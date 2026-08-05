const mongoose = require("mongoose");

const SubServiceSchema = new mongoose.Schema(
  {
    navigationService: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NavigationService",
      required: true,
    },
    title: { type: String, required: true },
    description: { type: String, default: "" },

    stats: {
      events: { type: String, default: "" },
      duration: { type: String, default: "" },
      price: { type: String, default: "" },
    },

    includedServices: [{ type: String }],

    rating: {
      value: { type: Number, default: 0 },
      reviews: { type: Number, default: 0 },
    },

    buttons: {
      packageText: { type: String, default: "Explore Packages" },
      quoteText: { type: String, default: "Get Free Quote" },
    },

    whatsapp: { type: String, default: "" },
    active: { type: Boolean, default: true },
    image: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SubService", SubServiceSchema);