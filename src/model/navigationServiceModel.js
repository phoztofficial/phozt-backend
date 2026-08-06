import mongoose from "mongoose";

const navigationServiceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    info: { type: String },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const NavigationService =
  mongoose.models.NavigationService ||
  mongoose.model("NavigationService", navigationServiceSchema);

export default NavigationService;