
import PublicLead from '../../model/publicLeadModel.js';
import ServicePage from '../../model/servicePageModel.js';

// =====================================================
// CREATE PUBLIC LEAD
// =====================================================

export const createPublicLead = async (req, res) => {
  try {
    const {
      name,
      contact,
      email,
      address,
      requirementDetails,
      eventBudget,
      serviceSlug,
      serviceName,
      vendorId,
      vendorName,
      source,
      assignedSingleVendor,
      assignedVendorGroup,
      isVerified,
    } = req.body;

    // =====================================================
    // BASIC VALIDATION
    // =====================================================

    if (!name || !contact) {
      return res.status(400).json({
        success: false,
        message: 'Name and WhatsApp number are required',
      });
    }

    // =====================================================
    // EMAIL VALIDATION
    // =====================================================

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    if (email && !emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address',
      });
    }

    // =====================================================
    // PHONE NUMBER VALIDATION
    // =====================================================

    const phoneRegex = /^\d{10}$/;

    if (!phoneRegex.test(contact)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 10-digit WhatsApp number',
      });
    }

    // =====================================================
    // INITIALIZE SERVICE-RELATED FIELDS
    // =====================================================

    let serviceId = null;
    let finalServiceName = null;
    let city = null;

    // =====================================================
    // DETERMINE LEAD SOURCE
    // =====================================================

    let leadSource = source || 'direct';

    if (!source) {
      if (serviceSlug) {
        leadSource = 'service_page';
      } else if (vendorId) {
        leadSource = 'vendor_pricing_request';
      }
    }

    // =====================================================
    // CASE 1:
    // FIND SERVICE USING SERVICE SLUG
    // =====================================================

    if (serviceSlug) {
      const service = await ServicePage.findOne({
        'basicInfo.slugUrl': serviceSlug,
      });

      if (service) {
        serviceId = service._id;
        finalServiceName = service.basicInfo.pageTitle;
        city = service.basicInfo.location;
      } else {
        console.log(`Service not found for slug: ${serviceSlug}`);
      }
    }

    // =====================================================
    // CASE 2:
    // USE SERVICE NAME FROM FRONTEND
    // =====================================================

    if (!finalServiceName && serviceName) {
      finalServiceName = serviceName;

      // Try to find the service by name
      // so serviceId and city can also be populated.
      const service = await ServicePage.findOne({
        'basicInfo.pageTitle': {
          $regex: serviceName,
          $options: 'i',
        },
      });

      if (service) {
        serviceId = service._id;
        city = service.basicInfo.location;
      }
    }

    // =====================================================
    // CASE 3:
    // FALLBACK TO SERVICE SLUG
    // =====================================================

    if (!finalServiceName && serviceSlug) {
      finalServiceName = serviceSlug
        .split('-')
        .map(
          (word) =>
            word.charAt(0).toUpperCase() + word.slice(1)
        )
        .join(' ');
    }

    // =====================================================
    // CREATE PUBLIC LEAD
    // =====================================================

    const lead = new PublicLead({
      name: name.trim(),
      contact,
      email: email || '',
      address: address || '',
      requirementDetails: requirementDetails || '',
      eventBudget: eventBudget || '',

      serviceId,
      serviceName: finalServiceName,

      city,

      vendorId: vendorId || null,
      vendorName: vendorName || null,

      source: leadSource,

      assignedSingleVendor:
        assignedSingleVendor || null,

      assignedVendorGroup:
        assignedVendorGroup || null,

      status:
        assignedSingleVendor || assignedVendorGroup
          ? 'assigned'
          : 'new',

      isVerified: isVerified || false,
    });

    // =====================================================
    // SAVE LEAD
    // =====================================================

    await lead.save();

    console.log(
      'Public lead saved successfully:',
      lead._id
    );

    // =====================================================
    // NO WHATSAPP NOTIFICATION
    // =====================================================
    //
    // WhatsApp notification has been completely removed.
    //
    // The lead is saved to MongoDB and returned to
    // the frontend/admin panel without sending any
    // WhatsApp notification.
    //
    // =====================================================

    // =====================================================
    // POPULATE ASSIGNED VENDOR / VENDOR GROUP
    // =====================================================

    const populatedLead = await PublicLead.findById(lead._id)
      .populate(
        'assignedSingleVendor',
        'businessName email mobile city'
      )
      .populate({
        path: 'assignedVendorGroup',
        select: 'groupName members',
        populate: {
          path: 'members',
          select: 'businessName email mobile city',
        },
      });

    // =====================================================
    // RESPONSE
    // =====================================================

    res.status(201).json({
      success: true,
      message: 'Lead created successfully',
      lead: populatedLead,
    });
  } catch (error) {
    console.error('Error creating public lead:', error);

    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// =====================================================
// GET ALL PUBLIC LEADS WITH PROPER POPULATION
// =====================================================

export const getAllPublicLeads = async (req, res) => {
  try {
    console.log('Fetching all public leads...');

    const leads = await PublicLead.find()
      .populate(
        'assignedSingleVendor',
        'businessName email mobile city'
      )
      .populate(
        'assignedVendorGroup',
        'groupName'
      )
      .exec();

    console.log(
      'Total leads found:',
      leads.length
    );

    // =====================================================
    // DEBUG: LOG LEAD ASSIGNMENTS
    // =====================================================

    leads.forEach((lead, index) => {
      console.log(`\n--- Lead ${index + 1} ---`);

      console.log('ID:', lead._id);
      console.log('Name:', lead.name);
      console.log('Status:', lead.status);
      console.log('Source:', lead.source);
      console.log('Service Name:', lead.serviceName);
      console.log('Vendor Name:', lead.vendorName);

      console.log(
        'assignedSingleVendor type:',
        typeof lead.assignedSingleVendor
      );

      console.log(
        'assignedSingleVendor:',
        JSON.stringify(
          lead.assignedSingleVendor,
          null,
          2
        )
      );

      console.log(
        'assignedVendorGroup type:',
        typeof lead.assignedVendorGroup
      );

      console.log(
        'assignedVendorGroup:',
        JSON.stringify(
          lead.assignedVendorGroup,
          null,
          2
        )
      );
    });

    // =====================================================
    // SERIALIZE LEADS
    // =====================================================

    const serializedLeads = JSON.parse(
      JSON.stringify(leads)
    );

    console.log(
      '\nSerialized leads sample:',
      JSON.stringify(
        serializedLeads[0],
        null,
        2
      )
    );

    res.json({
      success: true,
      leads: serializedLeads,
    });
  } catch (error) {
    console.error(
      'Error in getAllPublicLeads:',
      error
    );

    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// =====================================================
// GET SINGLE PUBLIC LEAD
// =====================================================

export const getPublicLeadById = async (req, res) => {
  try {
    const lead = await PublicLead.findById(
      req.params.id
    )
      .populate(
        'assignedSingleVendor',
        'businessName email mobile city'
      )
      .populate({
        path: 'assignedVendorGroup',
        select: 'groupName members',
        populate: {
          path: 'members',
          select: 'businessName email mobile city',
        },
      });

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
    }

    res.json({
      success: true,
      lead,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// =====================================================
// UPDATE PUBLIC LEAD
// =====================================================

export const updatePublicLead = async (req, res) => {
  try {
    const lead = await PublicLead.findById(
      req.params.id
    );

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
    }

    const {
      name,
      contact,
      email,
      address,
      requirementDetails,
      eventBudget,
      assignedSingleVendor,
      assignedVendorGroup,
      vendorId,
      vendorName,
      source,
      isVerified,
    } = req.body;

    if (name) {
      lead.name = name;
    }

    if (contact) {
      lead.contact = contact;
    }

    if (email) {
      lead.email = email;
    }

    if (address !== undefined) {
      lead.address = address;
    }

    if (requirementDetails) {
      lead.requirementDetails =
        requirementDetails;
    }

    if (eventBudget) {
      lead.eventBudget = eventBudget;
    }

    if (assignedSingleVendor !== undefined) {
      lead.assignedSingleVendor =
        assignedSingleVendor;
    }

    if (assignedVendorGroup !== undefined) {
      lead.assignedVendorGroup =
        assignedVendorGroup;
    }

    if (vendorId !== undefined) {
      lead.vendorId = vendorId;
    }

    if (vendorName !== undefined) {
      lead.vendorName = vendorName;
    }

    if (source !== undefined) {
      lead.source = source;
    }

    if (isVerified !== undefined) {
      lead.isVerified = isVerified;
    }

    // Update status based on assignment
    lead.status =
      lead.assignedSingleVendor ||
      lead.assignedVendorGroup
        ? 'assigned'
        : 'new';

    await lead.save();

    // =====================================================
    // POPULATE UPDATED LEAD
    // =====================================================

    const populatedLead =
      await PublicLead.findById(lead._id)
        .populate(
          'assignedSingleVendor',
          'businessName email mobile city'
        )
        .populate({
          path: 'assignedVendorGroup',
          select: 'groupName members',
          populate: {
            path: 'members',
            select:
              'businessName email mobile city',
          },
        });

    res.json({
      success: true,
      message: 'Lead updated successfully',
      lead: populatedLead,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// =====================================================
// DELETE PUBLIC LEAD
// =====================================================

export const deletePublicLead = async (req, res) => {
  try {
    const lead =
      await PublicLead.findByIdAndDelete(
        req.params.id
      );

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
    }

    res.json({
      success: true,
      message:
        'Public lead deleted from Lead Management only. Customer Database not affected.',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

