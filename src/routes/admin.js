import express from 'express';
import {
  adminLogin,
  assignLeadToGroup,
  adminForgotPassword,
  verifyAdminOtp,
  adminResetPassword,
  assignSingleVendor,
  createAdminLead,
  getAllAdminLeads,
  deleteAdminLead,
  getVendorPortfolioById,
  updateVendorProfileByAdmin,
  getVendorLeadsByAdmin,
  getReturnedLeadsByVendorForAdmin,
  getVendorPortfolioByAdmin,
  getVendorProfileByAdmin,
  toggleVendorStatus,
  getVendorById,
  getVendorStats,
  getLeadStats,
} from '../controller/admin/adminController.js';

import {
  getVendorsByService,
  createVendorGroup,
  getAllVendorGroups,
  removeMemberFromGroup,
  addVendorToGroup,
  deleteVendorGroup,
  getAllVendors,
} from '../controller/admin/vendorGroupController.js';

import { adminAuth } from '../middleware/adminAuth.js';
import {
  createLead,
  getLeadById,
  getAllLeads,
  deleteLead,
} from '../controller/leads/leadController.js';

import {
  createArticle,
  getAllArticles,
  getSingleArticle,
  updateArticle,
  deleteArticle,
  getArticleCount,
  getPublishedArticleCount,
  getPendingArticleCount,
  addArticleView,
  getTotalViews,
} from '../controller/articles/articleController.js';

import {
  getAllCustomers,
  deleteCustomer,
} from '../controller/costumer/customerController.js';


// OTP routes
import {
  sendOTP,
  resendOTP,
  verifyOTP,
  checkVerificationStatus,
} from '../controller/admin/otpController.js';

import { updateVendorStatus } from '../controller/admin/vendorsController.js';
import upload from '../middleware/upload.js';

const router = express.Router();

// Admin auth
router.post('/admin-login', adminLogin);
router.post('/admin-forgot-password', adminForgotPassword);
router.post('/admin-verify-otp', verifyAdminOtp);
router.post('/admin-reset-password', adminResetPassword);
router.post('/assign-lead', adminAuth, assignLeadToGroup);
router.post('/assign-single-vendor', adminAuth, assignSingleVendor);
router.post('/create-admin-lead', adminAuth, createAdminLead);
router.get('/admin-leads', adminAuth, getAllAdminLeads);
router.delete('/admin-lead/:id', adminAuth, deleteAdminLead);





// OTP routes (ADD HERE - after admin auth, before lead routes)
router.post('/send-otp', sendOTP);
router.post('/resend-otp', resendOTP);
router.post('/verify-otp', verifyOTP);
router.get('/verification-status/:phoneNumber', checkVerificationStatus);

//lead
router.post('/create-lead', adminAuth, createLead);
router.get('/lead/:id', adminAuth, getLeadById);
router.get('/all-leads', adminAuth, getAllLeads);
router.delete('/delete-lead/:id', adminAuth, deleteLead);
router.get('/lead-stats', getLeadStats);

//vendor
router.post('/create-vendor-group', adminAuth, createVendorGroup);
router.get('/all-vendors', adminAuth, getAllVendors);
router.get('/vendors-list', adminAuth, getVendorsByService);
router.get('/all-vendor-groups', adminAuth, getAllVendorGroups);
router.delete(
  '/vendor-groups/:groupId/dlt-member/:vendorId',
  adminAuth,
  removeMemberFromGroup,
);
router.post(
  '/vendor-groups/:groupId/add-member/:vendorId',
  adminAuth,
  addVendorToGroup,
);
router.delete('/vendor-groups/:groupId', adminAuth, deleteVendorGroup);
router.patch('/vendor-status/:vendorId', adminAuth, updateVendorStatus);
router.get('/vendor/:vendorId/leads', adminAuth, getVendorLeadsByAdmin);
router.get(
  '/returned-leads/:vendorId',
  adminAuth,
  getReturnedLeadsByVendorForAdmin,
);
router.get('/vendor/:vendorId/portfolio', adminAuth, getVendorPortfolioByAdmin);
router.get('/vendor/:vendorId/profile', adminAuth, getVendorProfileByAdmin);
router.patch('/vendor/toggle-status/:vendorId', adminAuth, toggleVendorStatus);
router.get('/vendor/:vendorId', adminAuth, getVendorById);
router.get('/stats', getVendorStats);

// articles
router.post(
  '/articles',
  adminAuth,
  upload.array('featuredImages', 5),
  createArticle,
);
router.get('/articles/count', adminAuth, getArticleCount);
router.get('/articles/count/published', adminAuth, getPublishedArticleCount);
router.get('/articles/count/pending', adminAuth, getPendingArticleCount);
router.get('/articles/total-views', getTotalViews);
router.get('/articles', getAllArticles);
router.get('/articles/:id', adminAuth, getSingleArticle);
router.get('/:id', getSingleArticle);
router.put(
  '/articles/:id',
  adminAuth,
  upload.array('featuredImages', 5),
  updateArticle,
);
router.delete('/articles/:id', adminAuth, deleteArticle);
router.post('/articles/:id/view', addArticleView);

// customer
router.get('/customers', adminAuth, getAllCustomers);
router.delete('/customers/:id', adminAuth, deleteCustomer);

router.get('/vendor/:vendorId/portfolio', adminAuth, getVendorPortfolioById);
router.put('/update-vendor/:vendorId', adminAuth, updateVendorProfileByAdmin);

// Protected admin dashboard route
router.get('/dashboard', adminAuth, (req, res) => {
  res.json({ message: 'Welcome to the admin dashboard', admin: req.admin });
});

export default router;
