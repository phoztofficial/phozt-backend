import Customer from '../../model/customerModel.js';
import AdminLead from '../../model/AdminLeadModel.js';
import PublicLead from '../../model/publicLeadModel.js';

//GET ALL
export const getAllCustomers = async (req, res) => {
  try {
    // Get all admin leads
    const adminLeads = await AdminLead.find().lean();

    // Get all public leads
    const publicLeads = await PublicLead.find().lean();

    // Sync admin leads to customer database
    for (const lead of adminLeads) {
      //  Check if this customer was manually deleted
      const existingCustomer = await Customer.findOne({
        sourceLeadId: lead._id,
        leadType: 'admin',
      });

      // Skip if customer was manually deleted
      if (existingCustomer?.isDeletedFromCustomerDB) {
        continue;
      }

      await Customer.findOneAndUpdate(
        { sourceLeadId: lead._id, leadType: 'admin' },
        {
          name: lead.name,
          contact: lead.contact,
          email: lead.email,
          address: lead.address,
          serviceName: lead.serviceName || 'Admin Created Lead',
          city: lead.city || '-',
          eventBudget: lead.eventBudget,
          eventDate: lead.createdAt,
          status: lead.status,
          leadType: 'admin',
          sourceLeadId: lead._id,
          isDeletedFromCustomerDB: false,
        },
        { upsert: true, new: true },
      );
    }

    // Sync public leads to customer database
    for (const lead of publicLeads) {
      // Check if this customer was manually deleted
      const existingCustomer = await Customer.findOne({
        sourceLeadId: lead._id,
        leadType: 'public',
      });

      // Skip if customer was manually deleted
      if (existingCustomer?.isDeletedFromCustomerDB) {
        continue;
      }

      await Customer.findOneAndUpdate(
        { sourceLeadId: lead._id, leadType: 'public' },
        {
          name: lead.name,
          contact: lead.contact,
          email: lead.email,
          address: lead.address,
          serviceName: lead.serviceName,
          city: lead.city,
          eventBudget: lead.eventBudget,
          eventDate: lead.eventDate,
          status: lead.status,
          leadType: 'public',
          sourceLeadId: lead._id,
          isDeletedFromCustomerDB: false,
        },
        { upsert: true, new: true },
      );
    }

    //Get all customers EXCEPT those marked as deleted
    const customers = await Customer.find({
      isDeletedFromCustomerDB: { $ne: true },
    }).sort({ createdAt: -1 });

    res.json({ success: true, customers });
  } catch (err) {
    console.error('Error in getAllCustomers:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE
export const deleteCustomer = async (req, res) => {
  try {
    // Soft delete: Mark as deleted instead of removing from DB
    const customer = await Customer.findByIdAndUpdate(
      req.params.id,
      { isDeletedFromCustomerDB: true },
      { new: true },
    );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
      });
    }

    res.json({
      success: true,
      message:
        'Customer deleted from Customer Database (Lead still exists in Lead Management)',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
