import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

// =====================================================
// FORMAT PHONE NUMBER FOR WHATSAPP
// =====================================================
//
// Examples:
//
// 9876543210
// -> 919876543210
//
// +91 9876543210
// -> 919876543210
//
// 919876543210
// -> 919876543210
//
// =====================================================

const formatForWhatsApp = phoneNumber => {
  const digitsOnly = String(phoneNumber || "").replace(/\D/g, "");

  if (!digitsOnly) {
    return "";
  }

  if (digitsOnly.startsWith("91") && digitsOnly.length === 12) {
    return digitsOnly;
  }

  if (digitsOnly.length === 10) {
    return `91${digitsOnly}`;
  }

  return digitsOnly;
};

// =====================================================
// META WHATSAPP CLOUD API URL
// =====================================================

const getWhatsAppMessagesUrl = () => {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!phoneNumberId) {
    throw new Error(
      "WHATSAPP_PHONE_NUMBER_ID is not configured"
    );
  }

  return `https://graph.facebook.com/v23.0/${phoneNumberId}/messages`;
};

// =====================================================
// SEND CUSTOM WHATSAPP MESSAGE
// =====================================================
//
// IMPORTANT:
//
// This function now uses Meta WhatsApp Cloud API.
//
// It is kept as a separate function so existing code that
// imports sendWhatsappMessage does not immediately break.
//
// For business-initiated WhatsApp messages, Meta normally
// requires an approved template outside the customer
// service window.
//
// =====================================================

export const sendWhatsappMessage = async ({
  phoneNumber,
  message,
}) => {
  try {
    // -------------------------------------------------
    // Validate message
    // -------------------------------------------------

    if (!message) {
      throw new Error("WhatsApp message is required");
    }

    // -------------------------------------------------
    // Validate Meta credentials
    // -------------------------------------------------

    if (!process.env.WHATSAPP_PHONE_NUMBER_ID) {
      throw new Error(
        "WHATSAPP_PHONE_NUMBER_ID is not configured"
      );
    }

    if (!process.env.WHATSAPP_TOKEN) {
      throw new Error(
        "WHATSAPP_TOKEN is not configured"
      );
    }

    // -------------------------------------------------
    // Validate phone number
    // -------------------------------------------------

    if (!phoneNumber) {
      throw new Error(
        "WhatsApp recipient number is required"
      );
    }

    const formattedNumber =
      formatForWhatsApp(phoneNumber);

    if (!formattedNumber) {
      throw new Error(
        "Invalid WhatsApp recipient number"
      );
    }

    // -------------------------------------------------
    // Meta API URL
    // -------------------------------------------------

    const url = getWhatsAppMessagesUrl();

    // -------------------------------------------------
    // IMPORTANT
    // -------------------------------------------------
    //
    // Custom text messages may only work when the
    // WhatsApp conversation is inside Meta's customer
    // service window.
    //
    // For lead notifications initiated by your server,
    // use sendLeadWhatsAppNotification() below because
    // it uses the approved template.
    //
    // -------------------------------------------------

    const payload = {
      messaging_product: "whatsapp",
      to: formattedNumber,
      type: "text",
      text: {
        preview_url: false,
        body: String(message),
      },
    };

    console.log(
      "========================================"
    );

    console.log(
      "Sending WhatsApp custom message through Meta"
    );

    console.log(
      "Recipient:",
      formattedNumber
    );

    console.log(
      "========================================"
    );

    // -------------------------------------------------
    // Send through Meta
    // -------------------------------------------------

    const response = await axios.post(
      url,
      payload,
      {
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      }
    );

    // -------------------------------------------------
    // Success
    // -------------------------------------------------

    console.log(
      "========================================"
    );

    console.log(
      "WhatsApp custom message sent successfully"
    );

    console.log(
      "Meta response:",
      response?.data
    );

    console.log(
      "========================================"
    );

    return {
      success: true,
      sent: true,
      data: response?.data,
    };
  } catch (error) {
    console.error(
      "========================================"
    );

    console.error(
      "WhatsApp custom message failed"
    );

    console.error(
      "Error:",
      error?.response?.data ||
        error?.message ||
        error
    );

    console.error(
      "========================================"
    );

    return {
      success: false,
      sent: false,
      error:
        error?.response?.data?.error?.message ||
        error?.response?.data?.error?.error_user_msg ||
        error?.message ||
        "Failed to send WhatsApp message",
    };
  }
};

// =====================================================
// SEND LEAD WHATSAPP NOTIFICATION
// =====================================================
//
// Flow:
//
// User submits form
//        ↓
// Lead saved to MongoDB
//        ↓
// sendLeadWhatsAppNotification()
//        ↓
// Meta WhatsApp Cloud API
//        ↓
// Approved template sent to client
//
// IMPORTANT:
//
// If WhatsApp fails, the lead remains saved.
//
// The controller should therefore NOT return 502 just
// because WhatsApp failed.
//
// =====================================================

export const sendLeadWhatsAppNotification =
  async lead => {
    try {
      // -------------------------------------------------
      // Validate lead
      // -------------------------------------------------

      if (!lead) {
        return {
          success: false,
          sent: false,
          error: "Lead data is required",
        };
      }

      // -------------------------------------------------
      // Validate Meta configuration
      // -------------------------------------------------

      const phoneNumberId =
        process.env.WHATSAPP_PHONE_NUMBER_ID;

      const accessToken =
        process.env.WHATSAPP_TOKEN;

      const templateName =
        process.env.WHATSAPP_LEAD_TEMPLATE_NAME;

      const templateLanguage =
        process.env.WHATSAPP_LEAD_TEMPLATE_LANGUAGE ||
        "en_US";

      const recipientNumber =
        process.env.WHATSAPP_LEAD_RECIPIENT_NUMBER;

      if (!phoneNumberId) {
        return {
          success: false,
          sent: false,
          error:
            "WHATSAPP_PHONE_NUMBER_ID is not configured",
        };
      }

      if (!accessToken) {
        return {
          success: false,
          sent: false,
          error:
            "WHATSAPP_TOKEN is not configured",
        };
      }

      if (!templateName) {
        return {
          success: false,
          sent: false,
          error:
            "WHATSAPP_LEAD_TEMPLATE_NAME is not configured",
        };
      }

      if (!recipientNumber) {
        return {
          success: false,
          sent: false,
          error:
            "WHATSAPP_LEAD_RECIPIENT_NUMBER is not configured",
        };
      }

      // -------------------------------------------------
      // Format recipient number
      // -------------------------------------------------

      const formattedRecipient =
        formatForWhatsApp(recipientNumber);

      if (!formattedRecipient) {
        return {
          success: false,
          sent: false,
          error:
            "WHATSAPP_LEAD_RECIPIENT_NUMBER is invalid",
        };
      }

      // -------------------------------------------------
      // Safely read lead fields
      // -------------------------------------------------

      const name =
        lead?.name || "N/A";

      const contact =
        lead?.contact ||
        lead?.phone ||
        lead?.mobile ||
        "N/A";

      const email =
        lead?.email || "N/A";

      const address =
        lead?.address ||
        lead?.location ||
        "N/A";

      const serviceName =
        lead?.serviceName ||
        lead?.requestedService ||
        "N/A";

      const requirementDetails =
        lead?.requirementDetails ||
        "N/A";

      const eventBudget =
        lead?.eventBudget ||
        "N/A";

      // -------------------------------------------------
      // Meta API URL
      // -------------------------------------------------

      const url =
        `https://graph.facebook.com/v23.0/${phoneNumberId}/messages`;

      // -------------------------------------------------
      // Build approved template payload
      // -------------------------------------------------
      //
      // Template:
      //
      // phozt_new_lead
      //
      // Language:
      //
      // en_US
      //
      // Body variables:
      //
      // {{1}} = Name
      // {{2}} = Phone
      // {{3}} = Email
      // {{4}} = Location
      // {{5}} = Service
      // {{6}} = Requirement
      //
      // -------------------------------------------------

      const payload = {
        messaging_product: "whatsapp",

        to: formattedRecipient,

        type: "template",

        template: {
          name: templateName,

          language: {
            code: templateLanguage,
          },

          components: [
            {
              type: "body",

              parameters: [
                {
                  type: "text",
                  text: String(name),
                },

                {
                  type: "text",
                  text: String(contact),
                },

                {
                  type: "text",
                  text: String(email),
                },

                {
                  type: "text",
                  text: String(address),
                },

                {
                  type: "text",
                  text: String(serviceName),
                },

                {
                  type: "text",
                  text: String(
                    requirementDetails
                  ),
                },
              ],
            },
          ],
        },
      };

      // -------------------------------------------------
      // Debug logs
      // -------------------------------------------------

      console.log(
        "========================================"
      );

      console.log(
        "NEW LEAD WHATSAPP NOTIFICATION"
      );

      console.log(
        "Sending through Meta WhatsApp Cloud API"
      );

      console.log(
        "Lead recipient:",
        formattedRecipient
      );

      console.log(
        "Template:",
        templateName
      );

      console.log(
        "Template language:",
        templateLanguage
      );

      console.log(
        "Lead:",
        {
          name,
          contact,
          email,
          address,
          serviceName,
          requirementDetails,
          eventBudget,
        }
      );

      console.log(
        "========================================"
      );

      // -------------------------------------------------
      // Send template through Meta
      // -------------------------------------------------

      const response = await axios.post(
        url,
        payload,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },

          timeout: 15000,
        }
      );

      // -------------------------------------------------
      // Success logs
      // -------------------------------------------------

      console.log(
        "========================================"
      );

      console.log(
        "Lead WhatsApp notification sent successfully"
      );

      console.log(
        "Meta response:",
        response?.data
      );

      console.log(
        "========================================"
      );

      return {
        success: true,
        sent: true,
        message:
          "Lead WhatsApp notification sent successfully",
        data: response?.data,
      };
    } catch (error) {
      // -------------------------------------------------
      // IMPORTANT
      // -------------------------------------------------
      //
      // DO NOT THROW.
      //
      // The lead is already saved to MongoDB.
      //
      // WhatsApp failure must NOT make the lead
      // submission fail.
      //
      // -------------------------------------------------

      console.error(
        "========================================"
      );

      console.error(
        "Lead WhatsApp notification failed"
      );

      console.error(
        "Meta error:",
        error?.response?.data ||
          error?.message ||
          error
      );

      console.error(
        "========================================"
      );

      return {
        success: false,
        sent: false,
        error:
          error?.response?.data?.error?.message ||
          error?.response?.data?.error?.error_user_msg ||
          error?.message ||
          "Failed to send lead WhatsApp notification",
      };
    }
  };

// =====================================================
// SEND OTP VIA WHATSAPP CLOUD API
// =====================================================
//
// EXISTING CUSTOMER OTP FUNCTIONALITY
//
// This remains separate from lead notifications.
//
// Customer submits login/signup phone number
//        ↓
// OTP generated
//        ↓
// This function sends OTP to customer
//
// =====================================================

export const sendWhatsAppOTP = async ({
  phoneNumber,
  otp,
  action = "Login",
}) => {
  try {
    // -------------------------------------------------
    // Validate phone number
    // -------------------------------------------------

    if (!phoneNumber) {
      return {
        success: false,
        error:
          "Phone number is required to send OTP",
      };
    }

    // -------------------------------------------------
    // Validate OTP
    // -------------------------------------------------

    if (!otp) {
      return {
        success: false,
        error: "OTP is required",
      };
    }

    // -------------------------------------------------
    // Validate WhatsApp Phone Number ID
    // -------------------------------------------------

    if (
      !process.env.WHATSAPP_PHONE_NUMBER_ID
    ) {
      return {
        success: false,
        error:
          "WHATSAPP_PHONE_NUMBER_ID is not configured",
      };
    }

    // -------------------------------------------------
    // Validate WhatsApp token
    // -------------------------------------------------

    if (!process.env.WHATSAPP_TOKEN) {
      return {
        success: false,
        error:
          "WHATSAPP_TOKEN is not configured",
      };
    }

    // -------------------------------------------------
    // Validate OTP template
    // -------------------------------------------------

    if (
      !process.env.WHATSAPP_TEMPLATE_NAME
    ) {
      return {
        success: false,
        error:
          "WHATSAPP_TEMPLATE_NAME is not configured",
      };
    }

    // -------------------------------------------------
    // Validate OTP template language
    // -------------------------------------------------

    if (
      !process.env.WHATSAPP_TEMPLATE_LANGUAGE
    ) {
      return {
        success: false,
        error:
          "WHATSAPP_TEMPLATE_LANGUAGE is not configured",
      };
    }

    // -------------------------------------------------
    // Format customer phone number
    // -------------------------------------------------

    const formattedNumber =
      formatForWhatsApp(phoneNumber);

    if (!formattedNumber) {
      return {
        success: false,
        error: "Invalid phone number",
      };
    }

    // -------------------------------------------------
    // Debug logs
    // -------------------------------------------------

    console.log(
      "========================================"
    );

    console.log(
      "Sending WhatsApp OTP"
    );

    console.log(
      "OTP recipient:",
      formattedNumber
    );

    console.log(
      "Action:",
      action
    );

    console.log(
      "OTP template:",
      process.env.WHATSAPP_TEMPLATE_NAME
    );

    console.log(
      "OTP language:",
      process.env.WHATSAPP_TEMPLATE_LANGUAGE
    );

    console.log(
      "========================================"
    );

    // -------------------------------------------------
    // Meta WhatsApp Cloud API
    // -------------------------------------------------

    const url =
      `https://graph.facebook.com/v23.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;

    const payload = {
      messaging_product: "whatsapp",

      // Actual customer's number
      to: formattedNumber,

      type: "template",

      template: {
        name:
          process.env.WHATSAPP_TEMPLATE_NAME,

        language: {
          code:
            process.env.WHATSAPP_TEMPLATE_LANGUAGE,
        },

        components: [
          {
            type: "body",

            parameters: [
              {
                type: "text",
                text: String(otp),
              },

              {
                type: "text",
                text: String(action),
              },
            ],
          },

          {
            type: "button",

            sub_type: "url",

            index: "0",

            parameters: [
              {
                type: "text",
                text: String(otp),
              },
            ],
          },
        ],
      },
    };

    // -------------------------------------------------
    // Send OTP
    // -------------------------------------------------

    const response = await axios.post(
      url,
      payload,
      {
        headers: {
          Authorization:
            `Bearer ${process.env.WHATSAPP_TOKEN}`,

          "Content-Type":
            "application/json",
        },

        timeout: 15000,
      }
    );

    // -------------------------------------------------
    // Success logs
    // -------------------------------------------------

    console.log(
      "========================================"
    );

    console.log(
      "WhatsApp OTP sent successfully"
    );

    console.log(
      "OTP recipient:",
      formattedNumber
    );

    console.log(
      "Action:",
      action
    );

    console.log(
      "Meta response:",
      response?.data
    );

    console.log(
      "========================================"
    );

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    // -------------------------------------------------
    // Error logs
    // -------------------------------------------------

    console.error(
      "========================================"
    );

    console.error(
      "WhatsApp OTP Error"
    );

    console.error(
      "Response:",
      error?.response?.data ||
        error?.message ||
        error
    );

    console.error(
      "========================================"
    );

    return {
      success: false,
      error:
        error?.response?.data ||
        error?.message ||
        "Failed to send WhatsApp OTP",
    };
  }
};