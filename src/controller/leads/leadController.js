
import Lead from "../../model/leadsModel.js";
import { sendLeadWhatsAppNotification } from "../../utils/sendWhatsapp.js";
// =====================================================
// CREATE NEW LEAD
// =====================================================
export const createLead = async (req, res) => {
  try {
    /*
     * Frontend LeadFormModal currently sends:
     *
     * name
     * contact
     * email
     * address
     * requirementDetails
     * eventBudget
     * serviceSlug
     *
     * We also support the older backend field names:
     *
     * city
     * requestedService
     * eventDate
     * message
     */

    const {
      name,
      contact,
      email,
      address,
      requirementDetails,
      eventBudget,
      serviceSlug,

      // Existing/older fields
      city,
      requestedService,
      eventDate,
      message,
    } = req.body;

    // =====================================================
    // VALIDATION
    // =====================================================

    if (!name || !contact || !eventBudget) {
      return res.status(400).json({
        message: "Name, contact and event budget are required",
        success: false,
      });
    }

    // =====================================================
    // CREATE LEAD
    // =====================================================

    const lead = new Lead({
      name,
      contact,

      // Keep email if your Lead model supports it
      email,

      // Use address from the new frontend.
      // Fall back to city for older requests.
      city: address || city,

      // Use requestedService if available.
      // Otherwise use serviceSlug.
      requestedService: requestedService || serviceSlug,

      // Keep eventDate if it comes from another existing form.
      eventDate,

      eventBudget,

      // Use requirementDetails from the current frontend.
      // Fall back to the old message field.
      message: requirementDetails || message,
    });

    // =====================================================
    // SAVE LEAD TO DATABASE
    // =====================================================

    await lead.save();

    console.log("Lead saved successfully:", lead._id);

    // =====================================================
    // SEND WHATSAPP NOTIFICATION
    // =====================================================
    //
    // IMPORTANT:
    // WhatsApp failure should NOT make the lead submission fail.
    //
    // The lead has already been saved above.
    // Therefore, even if Twilio is temporarily unavailable,
    // the lead will still appear in the admin panel.
    // =====================================================

    try {
      const whatsappResult =
        await sendLeadWhatsAppNotification({
          name: lead.name,
          contact: lead.contact,
          email: lead.email,
          address: lead.city,
          requirementDetails: lead.message,
          eventBudget: lead.eventBudget,
          requestedService: lead.requestedService,
          eventDate: lead.eventDate,
        });

      if (whatsappResult?.success) {
        console.log(
          "WhatsApp lead notification sent successfully"
        );
      } else {
        console.error(
          "WhatsApp notification failed:",
          whatsappResult?.error
        );
      }
    } catch (whatsappError) {
      console.error(
        "WhatsApp notification error:",
        whatsappError?.message || whatsappError
      );
    }

    // =====================================================
    // EXISTING RESPONSE
    // =====================================================

    return res.status(201).json({
      success: true,
      message: "Lead created successfully",
      lead,
    });

  } catch (error) {
    console.error("Error creating lead:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


// =====================================================
// GET A SPECIFIC LEAD
// =====================================================
export const getLeadById = async (req, res) => {
  try {
    const { id } = req.params;

    const lead = await Lead.findById(id);

    if (!lead) {
      return res.status(404).json({
        message: "Lead not found",
      });
    }

    res.status(200).json({
      message: "Lead fetched successfully",
      lead,
    });

  } catch (error) {
    console.error("Error fetching lead:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};


// =====================================================
// GET ALL LEADS
// =====================================================
export const getAllLeads = async (req, res) => {
  try {
    const leads = await Lead.find().sort({
      createdAt: -1,
    });

    res.status(200).json({
      message: "Leads fetched successfully",
      leads,
    });

  } catch (error) {
    console.error("Error fetching leads:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};


// =====================================================
// DELETE LEAD
// =====================================================
export const deleteLead = async (req, res) => {
  try {
    const { id } = req.params;

    const lead = await Lead.findByIdAndDelete(id);

    if (!lead) {
      return res.status(404).json({
        message: "Lead not found",
      });
    }

    res.status(200).json({
      message: "Lead deleted successfully",
    });

  } catch (error) {
    console.error("Error deleting lead:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

