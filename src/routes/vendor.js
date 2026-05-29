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
  getReturnedLeads,  trackVendorView,
  getVendorViewCount,
  resetVendorViewCount
} from '../controller/vendor/vendorController.js';
import {
  addPortfolioImage,
  getVendorPortfolio,
} from '../controller/vendor/portfolioController.js';
import { vendorAuth } from '../middleware/vendorAuth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

router.post('/vendor-register', registerVendor); //✅
router.post('/vendor-send-otp', sendVendorOtp); //✅
router.post('/vendor-verify-otp', verifyVendorOtp); //✅
router.post('/vendor-login', vendorLogin);

router.get('/get-vendor-profile', vendorAuth, getVendorProfile); //✅
router.put('/update-vendor-profile', vendorAuth, updateVendorProfile); //✅
router.get('/assigned-leads', vendorAuth, getVendorLeads); //✅
router.post(
  '/portfolio/image',
  vendorAuth,
  upload.single('file'),
  addPortfolioImage,
); //✅
router.get('/portfolio', vendorAuth, getVendorPortfolio); //✅

router.post('/return-lead', vendorAuth, ReturnLead);
router.post('/undo-return-lead', vendorAuth, undoReturnLead);
router.get('/returned-leads', vendorAuth, getReturnedLeads);




router.post('/:id/view', trackVendorView);
router.get('/:id/view-count', getVendorViewCount);
router.post('/:id/reset-views', vendorAuth, resetVendorViewCount);

// Example protected route
router.get('/vendor-dashboard', vendorAuth, (req, res) => {
  res.json({ message: `Welcome Vendor ${req.vendor.email}` });
}); //✅

export default router;
