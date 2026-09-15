import Twilio from "twilio";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

const client = Twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// Fixed WhatsApp recipient number (used ONLY for internal notification messages,
// e.g. alerting the team about a new lead — NOT for OTPs)
const CLIENT_WHATSAPP_NUMBER = "9148721299";

// ========================================
// Format a 10-digit Indian number for Meta's Cloud API
// Expects digits only, with country code, no + or spaces
// e.g. "9876543210" -> "919876543210"
// ========================================
const formatForWhatsApp = (phoneNumber) => {
  const digitsOnly = String(phoneNumber).replace(/\D/g, "");

  if (digitsOnly.startsWith("91") && digitsOnly.length === 12) {
    return digitsOnly;
  }

  return `91${digitsOnly}`;
};

// ========================================
// Send Custom WhatsApp Message (internal/team notification only)
// ========================================
export const sendWhatsappMessage = async (message) => {
  try {
    const sentMessage = await client.messages.create({
      from: process.env.TWILIO_WHATSAPP_NUMBER,
      to: `whatsapp:+91${CLIENT_WHATSAPP_NUMBER}`,
      body: message,
    });

    return sentMessage;
  } catch (error) {
    console.error("WhatsApp send error:", error.message);
    throw error;
  }
};

// ========================================
// Send OTP via WhatsApp Cloud API
// Sends to the ACTUAL user's phone number (not the fixed client number)
// ========================================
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

    const formattedNumber = formatForWhatsApp(phoneNumber);

    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",

        // Send to the actual lead's WhatsApp number
        to: formattedNumber,

        type: "template",
        template: {
          name: process.env.WHATSAPP_TEMPLATE_NAME,
          language: {
            code: process.env.WHATSAPP_TEMPLATE_LANGUAGE,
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
          Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
          "Content-Type": "application/json",
        },
      }
    );

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    console.error(
      "WhatsApp Error:",
      error?.response?.data || error.message
    );

    return {
      success: false,
      error: error?.response?.data || error.message,
    };
  }
};