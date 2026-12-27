import { env } from "./config/env.js";
// [SERVER] /Users/personal/Desktop/Phozt-server/phozt-backend/src/server.js

import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import compression from "compression";

import servicePageRoutes from "./routes/servicePageRoutes.js";
import adminRoutes from "./routes/admin.js";
import vendorRoutes from "./routes/vendor.js";
import headerRoutes from "./routes/header.js";
import navigationRoutes from "./routes/navigation.js";
import footerRoutes from "./routes/footer.js";
import citiesRoutes from "./routes/cities.js";
import pagesRoutes from "./routes/pages.js";
import publicRoutes from "./routes/publicLeads.js";
import articleRoutes from "./routes/articles.js";
import sitemapRouter from "./routes/sitemap.js";
import courseRoutes from "./routes/course.js";
import mentorRoutes from "./routes/mentor.js";


const app = express();

/* =========================================================
   CORS
========================================================= */

const allowedOrigins = [
  // Local development
  "http://localhost:3000",
  "http://127.0.0.1:3000",

  "http://localhost:3001",
  "http://127.0.0.1:3001",

  "http://localhost:5173",
  "http://127.0.0.1:5173",

  "http://localhost:5174",
  "http://127.0.0.1:5174",

  // Production website
  "https://phozt.com",
  "https://www.phozt.com",

  
  // Production admin panel
  "https://admin.phozt.com",
  "https://backend.phozt.com",
  "https://phozt-next.vercel.app",
  "https://phozt-admin.vercel.app"
];

/*
 * CORS options
 */
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no Origin header
    // Example: Postman / server-to-server requests
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    console.error(
      `❌ CORS blocked origin: ${origin}`
    );

    return callback(
      new Error(
        `Origin ${origin} not allowed by CORS`
      )
    );
  },

  credentials: true,
  
  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
  ],

  optionsSuccessStatus: 204,
};

/*
 * Apply CORS BEFORE all routes
 */
app.use(cors(corsOptions));

/*
 * Explicit preflight handling.
 *
 * This is important for:
 *
 * OPTIONS /admin/admin-login
 */
app.use((req, res, next) => {
  if (req.method === "OPTIONS") {
    const origin = req.headers.origin;

    if (
      !origin ||
      allowedOrigins.includes(origin)
    ) {
      if (origin) {
        res.header(
          "Access-Control-Allow-Origin",
          origin
        );
      }

      res.header(
        "Vary",
        "Origin"
      );

      res.header(
        "Access-Control-Allow-Credentials",
        "true"
      );

      res.header(
        "Access-Control-Allow-Methods",
        "GET,POST,PUT,PATCH,DELETE,OPTIONS"
      );

      res.header(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization"
      );

      return res.sendStatus(204);
    }

    return res.status(403).json({
      success: false,
      message: "CORS origin not allowed",
    });
  }

  next();
});

/* =========================================================
   Compression
========================================================= */

app.use(
  compression({
    threshold: 1024,
    level: 6,
  })
);

/* =========================================================
   Body Parser
========================================================= */

app.use(
  express.json()
);

app.use(
  express.urlencoded({
    extended: true,
  })
);

/* =========================================================
   Request Logger
========================================================= */

app.use(
  (req, res, next) => {
    console.log(
      `${req.method} ${req.originalUrl}`
    );

    if (req.headers.origin) {
      console.log(
        `Origin: ${req.headers.origin}`
      );
    }

    next();
  }
);

/* =========================================================
   Cache Headers
========================================================= */

app.use(
  (req, res, next) => {
    if (
      req.method === "GET" ||
      req.method === "HEAD"
    ) {
      /*
       * Static files
       */
      if (
        /\.(js|css|png|jpg|jpeg|gif|webp|avif|svg|ico|woff2?)$/i.test(
          req.path
        )
      ) {
        res.setHeader(
          "Cache-Control",
          "public, max-age=31536000, immutable"
        );
      }

      /*
       * Admin / authenticated API
       */
      else if (
        req.headers.authorization ||
        req.path.startsWith("/admin/")
      ) {
        res.setHeader(
          "Cache-Control",
          "no-store"
        );
      }

      /*
       * Other API routes
       */ 
      else if (
        req.path.startsWith("/") &&
        req.path !== "/"
      ) {
        res.setHeader(
          "Cache-Control",
          "public, max-age=60, stale-while-revalidate=120"
        );
      }
    }

    next();
  }
);

/* =========================================================
   Routes
========================================================= */

/*
 * ADMIN
 */
app.use(
  "/admin",
  adminRoutes
);

/*
 * VENDOR
 */
app.use(
  "/vendor",
  vendorRoutes
);

/*
 * HEADER
 */
app.use(
  "/header",
  headerRoutes
);

/*
 * NAVIGATION
 */
app.use(
  "/navigation",
  navigationRoutes
);

/*
 * FOOTER
 */
app.use(
  "/footer",
  footerRoutes
);

/*
 * CITIES
 */
app.use(
  "/cities",
  citiesRoutes
);

/*
 * PAGES
 */
app.use(
  "/pages",
  pagesRoutes
);

/*
 * SERVICE PAGES
 */
app.use(
  "/servicepages",
  servicePageRoutes
);

/*
 * PUBLIC LEADS
 */
app.use(
  "/public",
  publicRoutes
);

/*
 * ARTICLES
 */
app.use(
  "/articles",
  articleRoutes
);

/*
 * SITEMAP
 */
app.use(
  "/",
  sitemapRouter
);

/*
 * COURSES
 */
app.use(
  "/course",
  courseRoutes
);

/*
 * MENTORS
 */
app.use(
  "/mentor",
  mentorRoutes
);

/* =========================================================
   Test Route
========================================================= */

app.get(
  "/",
  (req, res) => {
    res.send(
      "Server is running..."
    );
  }
);

/* =========================================================
   404 HANDLER
========================================================= */

app.use(
  (req, res) => {
    console.log(
      `❌ 404 - ${req.method} ${req.originalUrl}`
    );

    res.status(404).json({
      success: false,
      message: "Route not found",
      path: req.originalUrl,
      method: req.method,
    });
  }
);

/* =========================================================
   ERROR HANDLER
========================================================= */

app.use(
  (err, req, res, next) => {
    console.error(
      "❌ SERVER ERROR:",
      err
    );

    /*
     * CORS errors
     */
    if (
      err.message &&
      err.message.includes(
        "not allowed by CORS"
      )
    ) {
      return res.status(403).json({
        success: false,
        message: err.message,
      });
    }

    res.status(
      err.status || 500
    ).json({
      success: false,
      message:
        err.message ||
        "Internal server error",
    });
  }
);

/* =========================================================
   MongoDB
========================================================= */

mongoose
  .connect(
    env.MONGO_URI
  )
  .then(
    () => {
      console.log(
        "✅ MongoDB connected"
      );
    }
  )
  .catch(
    (err) => {
      console.error(
        "❌ MongoDB Error:",
        err
      );
    }
  );

/* =========================================================
   Process Error Handling
========================================================= */

process.on(
  "uncaughtException",
  (error) => {
    console.error(
      "UNCAUGHT EXCEPTION:",
      error
    );
  }
);

process.on(
  "unhandledRejection",
  (error) => {
    console.error(
      "UNHANDLED REJECTION:",
      error
    );
  }
);

/* =========================================================
   Start Server
========================================================= */

const PORT =
  env.PORT || 8080;

app.listen(
  PORT,
  () => {
    console.log(
      `🚀 Server running on port ${PORT}`
    );

    console.log(
      "✅ CORS allowed origins:"
    );

    allowedOrigins.forEach(
      (origin) => {
        console.log(
          `   - ${origin}`
        );
      }
    );
  }
);