import mongoose from 'mongoose';

const publicLeadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    contact: { type: String, required: true },
    email: { type: String, required: true },
    address: { type: String, required: true },
    requirementDetails: { type: String, required: true },
    eventBudget: { type: String, required: true },

    // Make service fields optional
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServicePage',
      required: false,
      default: null,
    },
    serviceName: { 
      type: String, 
      required: false,
      default: null,
    },
    city: { 
      type: String, 
      required: false,
      default: null,
    },
    
    // New fields for vendor-specific leads
    vendorId: {
      type: String,
      default: null,
    },
    vendorName: {
      type: String,
      default: null,
    },
    source: {
      type: String,
      enum: ['service_page', 'vendor_page', 'vendor_pricing_request', 'direct', 'other'], // Added vendor_pricing_request
      default: 'direct',
    },
    
    eventDate: { type: Date, default: Date.now },

    assignedSingleVendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      default: null,
    },

    assignedVendorGroup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VendorGroup',
      default: null,
    },

    status: {
      type: String,
      enum: ['new', 'assigned', 'returned'],
      default: 'new',
    },

    returnedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      default: null,
    },

    returnedAt: {
      type: Date,
      default: null,
    },
    
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

export default mongoose.model('PublicLead', publicLeadSchema);