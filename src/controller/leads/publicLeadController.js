import PublicLead from '../../model/publicLeadModel.js';
import ServicePage from '../../model/servicePageModel.js';

import {
  sendLeadWhatsAppNotification,
} from '../../utils/sendWhatsapp.js';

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

      // Existing vendor-related fields
      vendorId,
      vendorName,
      source,
      assignedSingleVendor,
      assignedVendorGroup,
      isVerified,
    } = req.body;

    // =====================================================
    // DEBUG REQUEST
    // =====================================================

    console.log('');
    console.log('========================================');
    console.log('NEW PUBLIC LEAD REQUEST');
    console.log('========================================');

    console.log('Name:', name);
    console.log('Contact:', contact);
    console.log('Email:', email);
    console.log('Address:', address);
    console.log('Service Slug:', serviceSlug);
    console.log('Service Name:', serviceName);
    console.log('Source:', source);

    console.log('========================================');
    console.log('');

    // =====================================================
    // BASIC VALIDATION
    // =====================================================

    if (!name || !contact) {
      return res.status(400).json({
        success: false,
        leadSaved: false,
        whatsappSent: false,
        message: 'Name and WhatsApp number are required',
      });
    }

    // =====================================================
    // EMAIL VALIDATION
    // =====================================================

    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    if (email && !emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        leadSaved: false,
        whatsappSent: false,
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
        leadSaved: false,
        whatsappSent: false,
        message:
          'Please provide a valid 10-digit WhatsApp number',
      });
    }

    // =====================================================
    // INITIALIZE SERVICE FIELDS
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
      console.log(
        `Looking for service using slug: ${serviceSlug}`
      );

      const service = await ServicePage.findOne({
        'basicInfo.slugUrl': serviceSlug,
      });

      if (service) {
        serviceId = service._id;

        finalServiceName =
          service.basicInfo?.pageTitle ||
          serviceName ||
          serviceSlug;

        city =
          service.basicInfo?.location ||
          null;

        console.log(
          'Service found successfully'
        );

        console.log(
          'Service ID:',
          serviceId
        );

        console.log(
          'Service Name:',
          finalServiceName
        );

        console.log(
          'Service City:',
          city
        );
      } else {
        console.log(
          `Service not found for slug: ${serviceSlug}`
        );
      }
    }

    // =====================================================
    // CASE 2:
    // USE SERVICE NAME FROM FRONTEND
    // =====================================================

    if (!finalServiceName && serviceName) {
      finalServiceName = serviceName;

      console.log(
        `Trying to find service by name: ${serviceName}`
      );

      const service = await ServicePage.findOne({
        'basicInfo.pageTitle': {
          $regex: serviceName,
          $options: 'i',
        },
      });

      if (service) {
        serviceId = service._id;

        city =
          service.basicInfo?.location ||
          null;

        console.log(
          'Service found using service name'
        );

        console.log(
          'Service ID:',
          serviceId
        );

        console.log(
          'City:',
          city
        );
      } else {
        console.log(
          'Service not found using service name'
        );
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
            word.charAt(0).toUpperCase() +
            word.slice(1)
        )
        .join(' ');
    }

    // =====================================================
    // CASE 4:
    // FINAL FALLBACK
    // =====================================================

    if (!finalServiceName) {
      finalServiceName =
        serviceName ||
        'General Enquiry';
    }

    // =====================================================
    // CREATE PUBLIC LEAD
    // =====================================================

    const lead = new PublicLead({
      name: name.trim(),

      contact,

      email: email?.trim() || '',

      address: address?.trim() || '',

      requirementDetails:
        requirementDetails?.trim() || '',

      eventBudget:
        eventBudget?.trim() || '',

      serviceId,

      serviceName:
        finalServiceName,

      city,

      vendorId:
        vendorId || null,

      vendorName:
        vendorName || null,

      source:
        leadSource,

      assignedSingleVendor:
        assignedSingleVendor || null,

      assignedVendorGroup:
        assignedVendorGroup || null,

      status:
        assignedSingleVendor ||
        assignedVendorGroup
          ? 'assigned'
          : 'new',

      isVerified:
        isVerified || false,
    });

    // =====================================================
    // SAVE LEAD TO DATABASE
    // =====================================================

    await lead.save();

    console.log('');
    console.log('========================================');
    console.log('PUBLIC LEAD SAVED SUCCESSFULLY');
    console.log('========================================');

    console.log(
      'Lead ID:',
      lead._id.toString()
    );

    console.log(
      'Lead Name:',
      lead.name
    );

    console.log(
      'Lead Contact:',
      lead.contact
    );

    console.log(
      'Lead Email:',
      lead.email
    );

    console.log(
      'Lead Service:',
      lead.serviceName
    );

    console.log(
      'Lead Source:',
      lead.source
    );

    console.log('========================================');
    console.log('');

    // =====================================================
    // DATABASE SAVE STATUS
    // =====================================================

    const leadSaved = true;

    // =====================================================
    // SEND LEAD COPY TO CLIENT WHATSAPP
    // =====================================================

    let whatsappSent = false;
    let whatsappErrorMessage = null;

    try {
      console.log('');
      console.log(
        '========================================'
      );
      console.log(
        'SENDING LEAD TO CLIENT WHATSAPP'
      );
      console.log(
        '========================================'
      );

      const whatsappPayload = {
        name: lead.name,

        contact: lead.contact,

        email: lead.email,

        address: lead.address,

        requirementDetails:
          lead.requirementDetails,

        eventBudget:
          lead.eventBudget,

        // Keep both names for utility compatibility
        requestedService:
          lead.serviceName,

        serviceName:
          lead.serviceName,

        source:
          lead.source,

        city:
          lead.city,
      };

      console.log(
        'WhatsApp lead payload:',
        whatsappPayload
      );

      const whatsappResult =
        await sendLeadWhatsAppNotification(
          whatsappPayload
        );

      console.log(
        'WhatsApp utility response:',
        whatsappResult
      );

      if (
        whatsappResult?.success === true
      ) {
        whatsappSent = true;

        console.log('');
        console.log(
          '========================================'
        );
        console.log(
          'CLIENT WHATSAPP SENT SUCCESSFULLY'
        );
        console.log(
          '========================================'
        );

        if (whatsappResult?.sid) {
          console.log(
            'WhatsApp Message SID:',
            whatsappResult.sid
          );
        }

        console.log('');
      } else {
        whatsappErrorMessage =
          whatsappResult?.error ||
          whatsappResult?.message ||
          'WhatsApp notification failed';

        console.error('');
        console.error(
          '========================================'
        );
        console.error(
          'CLIENT WHATSAPP FAILED'
        );
        console.error(
          '========================================'
        );

        console.error(
          'Reason:',
          whatsappErrorMessage
        );

        console.error('');
      }
    } catch (whatsappError) {
      whatsappErrorMessage =
        whatsappError?.message ||
        'WhatsApp notification failed';

      console.error('');
      console.error(
        '========================================'
      );
      console.error(
        'CLIENT WHATSAPP ERROR'
      );
      console.error(
        '========================================'
      );

      console.error(
        'Error:',
        whatsappError
      );

      console.error('');
    }

    // =====================================================
    // POPULATE ASSIGNED VENDOR / VENDOR GROUP
    // =====================================================

    const populatedLead =
      await PublicLead.findById(
        lead._id
      )
        .populate(
          'assignedSingleVendor',
          'businessName email mobile city'
        )
        .populate({
          path: 'assignedVendorGroup',

          select:
            'groupName members',

          populate: {
            path: 'members',

            select:
              'businessName email mobile city',
          },
        });

    // =====================================================
    // WHATSAPP FAILED
    //
    // IMPORTANT:
    // Lead remains saved in MongoDB.
    //
    // Frontend MUST NOT show success.
    // =====================================================

    if (!whatsappSent) {
      console.error('');
      console.error(
        '========================================'
      );

      console.error(
        'LEAD SAVED BUT WHATSAPP FAILED'
      );

      console.error(
        '========================================'
      );

      console.error(
        'Lead saved:',
        leadSaved
      );

      console.error(
        'WhatsApp sent:',
        whatsappSent
      );

      console.error(
        'WhatsApp error:',
        whatsappErrorMessage
      );

      console.error(
        '========================================'
      );

      return res.status(201).json({
        success: false,

        leadSaved: true,

        whatsappSent: false,

        message:
          'Lead was saved, but WhatsApp notification could not be sent',

        lead: populatedLead,

        whatsappError:
          whatsappErrorMessage,
      });
    }

    // =====================================================
    // BOTH OPERATIONS SUCCESSFUL
    // =====================================================

    console.log('');
    console.log(
      '========================================'
    );

    console.log(
      'PUBLIC LEAD SUBMISSION COMPLETED'
    );

    console.log(
      '========================================'
    );

    console.log(
      'Lead saved:',
      leadSaved
    );

    console.log(
      'WhatsApp sent:',
      whatsappSent
    );

    console.log(
      'Lead ID:',
      lead._id
    );

    console.log(
      '========================================'
    );

    // =====================================================
    // SUCCESS RESPONSE
    // =====================================================

    return res.status(201).json({
      success: true,

      leadSaved: true,

      whatsappSent: true,

      message:
        'Query Form Submitted Successfully',

      lead: populatedLead,
    });
  } catch (error) {
    // =====================================================
    // CREATE LEAD ERROR
    // =====================================================

    console.error('');
    console.error(
      '========================================'
    );

    console.error(
      'ERROR CREATING PUBLIC LEAD'
    );

    console.error(
      '========================================'
    );

    console.error(
      error
    );

    console.error(
      '========================================'
    );

    return res.status(500).json({
      success: false,

      leadSaved: false,

      whatsappSent: false,

      message:
        'Server error',

      error:
        error?.message ||
        'Unknown server error',
    });
  }
};

// =====================================================
// GET ALL PUBLIC LEADS
// =====================================================

export const getAllPublicLeads = async (
  req,
  res
) => {
  try {
    console.log(
      'Fetching all public leads...'
    );

    const leads =
      await PublicLead.find()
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
    // DEBUG LOGGING
    // =====================================================

    leads.forEach((lead, index) => {
      console.log(
        `\n--- Lead ${index + 1} ---`
      );

      console.log(
        'ID:',
        lead._id
      );

      console.log(
        'Name:',
        lead.name
      );

      console.log(
        'Contact:',
        lead.contact
      );

      console.log(
        'Email:',
        lead.email
      );

      console.log(
        'Status:',
        lead.status
      );

      console.log(
        'Source:',
        lead.source
      );

      console.log(
        'Service Name:',
        lead.serviceName
      );

      console.log(
        'Vendor Name:',
        lead.vendorName
      );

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

    const serializedLeads =
      JSON.parse(
        JSON.stringify(leads)
      );

    if (serializedLeads.length > 0) {
      console.log(
        '\nSerialized leads sample:',
        JSON.stringify(
          serializedLeads[0],
          null,
          2
        )
      );
    }

    // =====================================================
    // RESPONSE
    // =====================================================

    return res.json({
      success: true,

      leads: serializedLeads,
    });
  } catch (error) {
    console.error(
      'Error in getAllPublicLeads:',
      error
    );

    return res.status(500).json({
      success: false,

      error:
        error?.message ||
        'Unable to fetch public leads',
    });
  }
};

// =====================================================
// GET SINGLE PUBLIC LEAD
// =====================================================

export const getPublicLeadById = async (
  req,
  res
) => {
  try {
    const lead =
      await PublicLead.findById(
        req.params.id
      )
        .populate(
          'assignedSingleVendor',
          'businessName email mobile city'
        )
        .populate({
          path: 'assignedVendorGroup',

          select:
            'groupName members',

          populate: {
            path: 'members',

            select:
              'businessName email mobile city',
          },
        });

    if (!lead) {
      return res.status(404).json({
        success: false,

        message:
          'Lead not found',
      });
    }

    return res.json({
      success: true,

      lead,
    });
  } catch (error) {
    console.error(
      'Error fetching public lead:',
      error
    );

    return res.status(500).json({
      success: false,

      error:
        error?.message ||
        'Unable to fetch public lead',
    });
  }
};

// =====================================================
// UPDATE PUBLIC LEAD
// =====================================================

export const updatePublicLead = async (
  req,
  res
) => {
  try {
    const lead =
      await PublicLead.findById(
        req.params.id
      );

    if (!lead) {
      return res.status(404).json({
        success: false,

        message:
          'Lead not found',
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

    // =====================================================
    // UPDATE BASIC FIELDS
    // =====================================================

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

    if (
      requirementDetails !== undefined
    ) {
      lead.requirementDetails =
        requirementDetails;
    }

    if (eventBudget !== undefined) {
      lead.eventBudget =
        eventBudget;
    }

    // =====================================================
    // UPDATE ASSIGNMENT
    // =====================================================

    if (
      assignedSingleVendor !== undefined
    ) {
      lead.assignedSingleVendor =
        assignedSingleVendor;
    }

    if (
      assignedVendorGroup !== undefined
    ) {
      lead.assignedVendorGroup =
        assignedVendorGroup;
    }

    // =====================================================
    // UPDATE VENDOR INFORMATION
    // =====================================================

    if (vendorId !== undefined) {
      lead.vendorId =
        vendorId;
    }

    if (vendorName !== undefined) {
      lead.vendorName =
        vendorName;
    }

    // =====================================================
    // UPDATE SOURCE
    // =====================================================

    if (source !== undefined) {
      lead.source =
        source;
    }

    // =====================================================
    // UPDATE VERIFICATION
    // =====================================================

    if (isVerified !== undefined) {
      lead.isVerified =
        isVerified;
    }

    // =====================================================
    // UPDATE STATUS
    // =====================================================

    lead.status =
      lead.assignedSingleVendor ||
      lead.assignedVendorGroup
        ? 'assigned'
        : 'new';

    // =====================================================
    // SAVE UPDATED LEAD
    // =====================================================

    await lead.save();

    // =====================================================
    // POPULATE UPDATED LEAD
    // =====================================================

    const populatedLead =
      await PublicLead.findById(
        lead._id
      )
        .populate(
          'assignedSingleVendor',
          'businessName email mobile city'
        )
        .populate({
          path: 'assignedVendorGroup',

          select:
            'groupName members',

          populate: {
            path: 'members',

            select:
              'businessName email mobile city',
          },
        });

    return res.json({
      success: true,

      message:
        'Lead updated successfully',

      lead:
        populatedLead,
    });
  } catch (error) {
    console.error(
      'Error updating public lead:',
      error
    );

    return res.status(500).json({
      success: false,

      error:
        error?.message ||
        'Unable to update public lead',
    });
  }
};

// =====================================================
// DELETE PUBLIC LEAD
// =====================================================

export const deletePublicLead = async (
  req,
  res
) => {
  try {
    const lead =
      await PublicLead.findByIdAndDelete(
        req.params.id
      );

    if (!lead) {
      return res.status(404).json({
        success: false,

        message:
          'Lead not found',
      });
    }

    return res.json({
      success: true,

      message:
        'Public lead deleted from Lead Management only. Customer Database not affected.',
    });
  } catch (error) {
    console.error(
      'Error deleting public lead:',
      error
    );

    return res.status(500).json({
      success: false,

      error:
        error?.message ||
        'Unable to delete public lead',
    });
  }
};