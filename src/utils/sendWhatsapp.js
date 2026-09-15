
import Twilio from "twilio";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

// =====================================================
// TWILIO CLIENT
// =====================================================

const client = Twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// =====================================================
// INTERNAL CLIENT WHATSAPP NUMBER
// Lead notifications will be sent here
// =====================================================

const CLIENT_WHATSAPP_NUMBER = "9148721299";

// =====================================================
// FORMAT INDIAN WHATSAPP NUMBER
// =====================================================

const formatForWhatsApp = (phoneNumber) => {
  const digitsOnly = String(phoneNumber || "").replace(/\D/g, "");

  if (!digitsOnly) {
    return "";
  }

  // Already has India country code
  if (digitsOnly.startsWith("91") && digitsOnly.length === 12) {
    return digitsOnly;
  }

  // Normal 10-digit Indian number
  if (digitsOnly.length === 10) {
    return `91${digitsOnly}`;
  }

  return digitsOnly;
};

// =====================================================
// SEND LEAD / INTERNAL WHATSAPP MESSAGE
// =====================================================
//
// This function is already used by:
//
// publicLeadController.js
//
//     await sendWhatsappMessage(message);
//
// Therefore we keep the function name unchanged so
// existing functionality is not broken.
//
// =====================================================

export const sendWhatsappMessage = async (message) => {
  try {
    if (!message) {
      throw new Error("WhatsApp message cannot be empty");
    }

    const recipientNumber =
      formatForWhatsApp(CLIENT_WHATSAPP_NUMBER);

    if (!recipientNumber) {
      throw new Error(
        "Client WhatsApp number is not configured"
      );
    }

    console.log(
      "Sending lead WhatsApp notification to:",
      `+${recipientNumber}`
    );

    const sentMessage = await client.messages.create({
      from: process.env.TWILIO_WHATSAPP_NUMBER,
      to: `whatsapp:+${recipientNumber}`,
      body: message.trim(),
    });

    console.log(
      "Lead WhatsApp notification sent successfully:",
      sentMessage.sid
    );

    return sentMessage;

  } catch (error) {
    console.error(
      "WhatsApp send error:",
      error?.response?.data ||
        error?.message ||
        error
    );

    throw error;
  }
};

// =====================================================
// OPTIONAL HELPER
// SEND LEAD DETAILS DIRECTLY
// =====================================================
//
// This is not required by your current controller,
// but it is available if you want to use it later.
//
// =====================================================

export const sendLeadWhatsAppNotification = async (lead) => {
  try {
    if (!lead) {
      throw new Error("Lead data is required");
    }

    const message = `
📢 NEW ENQUIRY RECEIVED

👤 Name:
${lead.name || "N/A"}

📱 WhatsApp Number:
${lead.contact || "N/A"}

📧 Email:
${lead.email || "N/A"}

🎯 Service:
${lead.serviceName || "N/A"}

📍 Address:
${lead.address || "N/A"}

💰 Budget:
${lead.eventBudget || "N/A"}

📝 Requirement:
${lead.requirementDetails || "N/A"}

🕐 Submitted:
${new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    })}

━━━━━━━━━━━━━━━━━━

Please check the Admin Panel for complete lead details.
`.trim();

    return await sendWhatsappMessage(message);

  } catch (error) {
    console.error(
      "Lead WhatsApp notification failed:",
      error?.message || error
    );

    throw error;
  }
};

// =====================================================
// SEND OTP VIA WHATSAPP CLOUD API
// =====================================================
//
// Existing OTP functionality.
// DO NOT CHANGE THE API structure here.
// =====================================================

export const sendWhatsAppOTP = async ({
  phoneNumber,
  otp,
  action = "Login",
}) => {
  try {
    if (!phoneNumber) {
      return {
        success: false,
        error: "Phone number is required to send OTP",
      };
    }

    const formattedNumber =
      formatForWhatsApp(phoneNumber);

    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",

        // Actual user's WhatsApp number
        to: formattedNumber,

        type: "template",

        template: {
          name: process.env.WHATSAPP_TEMPLATE_NAME,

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
                  text: otp,
                },
                {
                  type: "text",
                  text: action,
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
                  text: otp,
                },
              ],
            },
          ],
        },
      },

      {
        headers: {
          Authorization:
            `Bearer ${process.env.WHATSAPP_TOKEN}`,

          "Content-Type":
            "application/json",
        },
      }
    );

    return {
      success: true,
      data: response.data,
    };

  } catch (error) {
    console.error(
      "WhatsApp OTP Error:",
      error?.response?.data ||
        error.message
    );

    return {
      success: false,
      error:
        error?.response?.data ||
        error.message,
    };
  }
};

