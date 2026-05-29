// import mongoose from 'mongoose';

// const adminLeadSchema = new mongoose.Schema(
//   {
//     name: {
//       type: String,
//       required: true,
//       trim: true,
//     },

//     contact: {
//       type: String,
//       required: true,
//     },

//     email: {
//       type: String,
//       trim: true,
//     },

//     address: {
//       type: String,
//     },

//     requirementDetails: {
//       type: String,
//     },

//     eventBudget: {
//       type: String,
//     },

//     assignedSingleVendor: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'Vendor',
//       default: null,
//     },

//     assignedVendorGroup: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'VendorGroup',
//       default: null,
//     },

//     status: {
//       type: String,
//       enum: ['new', 'assigned'],
//       default: 'new',
//     },

//     createdBy: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'Admin',
//       default: null,
//     },
//   },
//   { timestamps: true },
// );

// export default mongoose.model('AdminLead', adminLeadSchema);

import mongoose from 'mongoose';

const adminLeadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    contact: { type: String, required: true },
    email: { type: String, trim: true },
    address: { type: String },
    requirementDetails: { type: String },
    eventBudget: { type: String },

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

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
  },
  { timestamps: true },
);

export default mongoose.model('AdminLead', adminLeadSchema);
