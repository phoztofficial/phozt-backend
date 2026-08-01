import Twilio from "twilio";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

const client = Twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// Fixed WhatsApp recipient number
const CLIENT_WHATSAPP_NUMBER = "919148721299";

// ========================================
// Send Custom WhatsApp Message
// ========================================
export const sendWhatsappMessage = async (message) => {
  try {
    const sentMessage = await client.messages.create({
      from: process.env.TWILIO_WHATSAPP_NUMBER,
      to: "whatsapp:+919148721299",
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
// ========================================
export const sendWhatsAppOTP = async ({
  phoneNumber,
  otp,
  action = "Login",
}) => {
  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",

        // Always send to client's number
        to: CLIENT_WHATSAPP_NUMBER,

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