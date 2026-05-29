// import mongoose from "mongoose";

// const serviceSchema = new mongoose.Schema({
//   title: { type: String, required: true },
//   areas: [{ type: String }],
// });

// const secondaryFooterSchema = new mongoose.Schema({
//   city: { type: String, required: true },
//   services: [serviceSchema],
// }, { timestamps: true });

// export default mongoose.model("SecondaryFooter", secondaryFooterSchema);
// import mongoose from 'mongoose';

// const areaSchema = new mongoose.Schema({
//   areaName: { type: String, required: true },
//   areaLink: { type: String, required: true },
// });

// const secondaryFooterSchema = new mongoose.Schema(
//   {
//     city: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'City', // <-- comes from cities collection (dropdown)
//       required: true,
//     },

//     service: {
//       type: String,
//       enum: ['Photography', 'Decoration', 'Makeup', 'Catering'],
//       required: true,
//     },

//     areas: {
//       type: [areaSchema], // <-- 30+ area-link pairs
//       validate: [(arr) => arr.length > 0, 'At least one area is required'],
//     },
//   },
//   { timestamps: true }
// );

// export default mongoose.model('SecondaryFooter', secondaryFooterSchema);

import mongoose from 'mongoose';

const areaSchema = new mongoose.Schema({
  areaName: { type: String, required: true },
  areaLink: { type: String, required: true },
});

const secondaryFooterSchema = new mongoose.Schema(
  {
    city: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'City',
      required: true,
    },
    service: {
      type: String,
      enum: ['Photography', 'Decoration', 'Makeup', 'Catering'],
      required: true,
    },
    areas: {
      type: [areaSchema],
      required: true,
      validate: {
        validator: (arr) => arr.length > 0,
        message: 'At least one area is required',
      },
    },
  },
  {
    timestamps: true,
    strict: true, // This prevents extra fields like "services" from being saved
  }
);

export default mongoose.model('SecondaryFooter', secondaryFooterSchema);
