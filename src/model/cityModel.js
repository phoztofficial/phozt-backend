import mongoose from "mongoose";

const areaSchema = new mongoose.Schema(
  {
    areaName: {
      type: String,
      required: true,
      trim: true
    },
    pinCode: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active"
    }
  },
  {
    _id: true,
    timestamps: true
  }
);

const citySchema = new mongoose.Schema(
  {
    cityName: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    isActive: {
      type: Boolean,
      default: true
    },

    totalLocalAreas: {
      type: Number,
      default: 0,
      min: 0
    },

    pinCode: {
      type: String,
      required: true,
      trim: true
    },

    cityImage: {
      type: String,
      default: ""
    },

    proCount: {
      type: Number,
      default: 0
    },

    areas: {
      type: [areaSchema],
      default: []
    },
    
  },
  {
    timestamps: true
  }
);

// NO MIDDLEWARE AT ALL - comment out everything

const City = mongoose.model("City", citySchema);

export default City; 