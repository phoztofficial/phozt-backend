import express from 'express';
import {
  registerVendor,
  sendVendorOtp,
  verifyVendorOtp,
  vendorLogin,
  getVendorProfile,
  updateVendorProfile,
  getVendorLeads,
  undoReturnLead,
  ReturnLead,
  getReturnedLeads,
  trackVendorView,
  getVendorViewCount,
  resetVendorViewCount,
  getVendorDetails,
} from '../controller/vendor/vendorController.js';

import {
  addPortfolioImage,
  getVendorPortfolio,
} from '../controller/vendor/portfolioController.js';

import { vendorAuth } from '../middleware/vendorAuth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

/* =========================================================
   AUTH
========================================================= */

router.post('/vendor-register', registerVendor);
router.post('/vendor-send-otp', sendVendorOtp);
router.post('/vendor-verify-otp', verifyVendorOtp);
router.post('/vendor-login', vendorLogin);

/* =========================================================
   PROFILE
========================================================= */

router.get('/get-vendor-profile', vendorAuth, getVendorProfile);

router.put(
  '/update-vendor-profile',
  vendorAuth,
  updateVendorProfile
);

/* =========================================================
   PORTFOLIO
========================================================= */

router.post(
  '/portfolio/image',
  vendorAuth,
  upload.single('file'),
  addPortfolioImage
);

router.get(
  '/portfolio',
  vendorAuth,
  getVendorPortfolio
);

/* =========================================================
   LEADS
========================================================= */

router.get(
  '/assigned-leads',
  vendorAuth,
  getVendorLeads
);

router.post(
  '/return-lead',
  vendorAuth,
  ReturnLead
);

router.post(
  '/undo-return-lead',
  vendorAuth,
  undoReturnLead
);

router.get(
  '/returned-leads',
  vendorAuth,
  getReturnedLeads
);

/* =========================================================
   PUBLIC VENDOR DETAILS
   Used by:
   GET /api/vendor/details/:vendorSlug
========================================================= */

router.get(
  '/details/:vendorSlug',
  getVendorDetails
);

/* =========================================================
   VIEW COUNT
========================================================= */

// Increase view count
router.post(
  '/:id/view',
  trackVendorView
);

// Get current view count
router.get(
  '/:id/view-count',
  getVendorViewCount
);

// Reset view count (protected)
router.post(
  '/:id/reset-views',
  vendorAuth,
  resetVendorViewCount
);

/* =========================================================
   DASHBOARD
========================================================= */

router.get(
  '/vendor-dashboard',
  vendorAuth,
  (req, res) => {
    res.json({
      message: `Welcome Vendor ${req.vendor.email}`,
    });
  }
);

export default router;