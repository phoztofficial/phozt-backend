import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    name: String,
    contact: String,
    email: String,
    address: String,
    serviceName: String,
    city: String,
    eventBudget: String,

    leadType: {
      type: String,
      enum: ['admin', 'public'],
      required: true,
    },

    sourceLeadId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    eventDate: {
      type: Date,
      default: Date.now,
    },

    status: {
      type: String,
      enum: ['new', 'assigned', 'returned'],
      default: 'new',
    },

    isDeletedFromCustomerDB: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

export default mongoose.model('Customer', customerSchema);
