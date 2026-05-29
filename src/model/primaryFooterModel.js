import mongoose from "mongoose";

// Updated schema for footer items with links
const footerItemSchema = new mongoose.Schema({
  label: { type: String, required: true },
  link: { type: String, required: true }
});

const socialLinkSchema = new mongoose.Schema({
  platform: { type: String, required: true },
  url: { type: String, required: true }
});

const primaryFooterSchema = new mongoose.Schema(
  {
    logo: { type: String },
    quote: { type: String },
    knowUs: [footerItemSchema], // Now stores objects with label and link
    services: [footerItemSchema], // Now stores objects with label and link
    needToKnow: [footerItemSchema], // Now stores objects with label and link
    socialLinks: [socialLinkSchema],
  },
  { timestamps: true }
);

const PrimaryFooter = mongoose.model("PrimaryFooter", primaryFooterSchema);

export default PrimaryFooter;