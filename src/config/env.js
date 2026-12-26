import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// Single place where configuration is loaded. Every other module imports
// `env` from here instead of reading process.env directly.
//
// Load order:
//   1. Real environment variables (production: injected by Docker/EC2).
//   2. The .env file at the backend root (local development).
// dotenv never overrides a variable that is already set, so production
// values always win over anything in .env.

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({
  path: path.resolve(__dirname, "../../.env"),
});

const read = (name, fallback = "") => process.env[name] || fallback;

export const env = Object.freeze({
  // Server
  NODE_ENV: read("NODE_ENV", "development"),
  PORT: Number(read("PORT", "8080")),
  FRONTEND_URL: read("FRONTEND_URL"),

  // Database
  MONGO_URI: read("MONGO_URI"),

  // Auth
  JWT_SECRET: read("JWT_SECRET"),
  ADMIN_EMAIL: read("ADMIN_EMAIL"),

  // Email (Nodemailer)
  EMAIL_USER: read("EMAIL_USER"),
  EMAIL_PASS: read("EMAIL_PASS"),

  // WhatsApp Cloud API
  WHATSAPP_PHONE_NUMBER_ID: read("WHATSAPP_PHONE_NUMBER_ID"),
  WHATSAPP_TOKEN: read("WHATSAPP_TOKEN"),
  WHATSAPP_TEMPLATE_NAME: read("WHATSAPP_TEMPLATE_NAME"),
  WHATSAPP_TEMPLATE_LANGUAGE: read("WHATSAPP_TEMPLATE_LANGUAGE"),
  WHATSAPP_LEAD_RECIPIENT_NUMBER: read("WHATSAPP_LEAD_RECIPIENT_NUMBER"),
  WHATSAPP_LEAD_TEMPLATE_NAME: read("WHATSAPP_LEAD_TEMPLATE_NAME"),
  WHATSAPP_LEAD_TEMPLATE_LANGUAGE: read("WHATSAPP_LEAD_TEMPLATE_LANGUAGE"),

  // AWS (S3 for images, SNS for OTP)
  AWS_REGION: read("AWS_REGION", "ap-south-1"),
  AWS_ACCESS_KEY_ID: read("AWS_ACCESS_KEY_ID"),
  AWS_SECRET_ACCESS_KEY: read("AWS_SECRET_ACCESS_KEY"),
  S3_BUCKET_NAME: read("S3_BUCKET_NAME"),

  // Next.js revalidation
  NEXTJS_REVALIDATE_URL: read(
    "NEXTJS_REVALIDATE_URL",
    "https://phozt.com/api/revalidate"
  ),
  REVALIDATE_SECRET: read("REVALIDATE_SECRET"),
});

// Fail fast at startup instead of failing on the first request.
const REQUIRED = ["MONGO_URI", "JWT_SECRET", "S3_BUCKET_NAME"];
const missing = REQUIRED.filter((key) => !env[key]);

if (missing.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missing.join(", ")}. ` +
      "Set them in phozt-backend/.env (local) or in the server environment (production)."
  );
}
