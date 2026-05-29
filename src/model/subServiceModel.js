import mongoose from "mongoose";

const subServiceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String },
    buttonTitle: { type: String },
    buttonUrl: { type: String },
    image: { type: String },
    navigationService: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NavigationService",
      required: true,
    },
    active: { 
      type: Boolean, 
      default: true 
    },
  },
  { timestamps: true }
);

const SubService = mongoose.model("SubService", subServiceSchema);
export default SubService; // Keep default export