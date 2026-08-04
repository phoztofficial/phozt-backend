import express from 'express';
import multer from 'multer';
import { adminAuth } from '../middleware/adminAuth.js';

// Home Page Controllers
import {
  createHomePage,
  getAllHomePages,
  getHomePageById,
  getHomePageBySlug,
  getHomePageByLocation,
  updateHomePage,
  updateHomePageStatus,
  deleteHomePage,
  bulkDeleteHomePages,
  getVendorBySlug,
  addBlock,
  updateBlock,
  deleteBlock,
  getHomePageStats,
  duplicateHomePage,
  addReview,
  updateReview,
  deleteReview,
  toggleReviewDisplay,
} from "../controller/pages/homePageController.js";

// Service Page Controllers
// NOTE: only functions that actually exist as named exports in
// servicePageController.js are imported here. The ones removed below
// (getServicePageByLocation, searchServicePages, updateServicePageStatus,
// getServiceVendorBySlug, getServicePageStats, updateServiceReview,
// toggleServiceReviewDisplay) do not exist yet — see TODOs further down.
import {
  createServicePage,
  getAllServicePages,
  getServicePageById,
  getServicePageBySlug,
  getServicePageByBasicInfoSlug,
  updateServicePage,
  deleteServicePage,
  bulkDeleteServicePages,
  addServiceReview,
  deleteServiceReview,
} from "../controller/pages/servicePageController.js";

const router = express.Router();

const MAX_IMAGE_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_PAGE_UPLOAD_FILES = 250;
const MAX_VENDOR_PORTFOLIO_IMAGES = 50;

// Multer Storage Setup
const storage = multer.memoryStorage();

const singleImageUpload = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_FILE_SIZE },
  fileFilter: (_req, file, callback) => {
    if (!file.mimetype?.startsWith('image/')) {
      return callback(new Error('Only image files can be uploaded'));
    }
    callback(null, true);
  },
});

const createPageUpload = () => {
  const vendorPortfolioCounts = new Map();

  return multer({
    storage,
    limits: {
      fileSize: MAX_IMAGE_FILE_SIZE,
      files: MAX_PAGE_UPLOAD_FILES,
    },
    fileFilter: (_req, file, callback) => {
      if (!file.mimetype?.startsWith('image/')) {
        return callback(new Error('Only image files can be uploaded'));
      }

      const portfolioMatch = file.fieldname.match(
        /^otherVendor(\d+)_vendor(\d+)_portfolio\d+$/,
      );
      const isPageImage =
        file.fieldname === 'bannerImage' ||
        /^blockImage\d+$/.test(file.fieldname) ||
        portfolioMatch;

      if (!isPageImage) {
        return callback(new Error(`Unexpected image field: ${file.fieldname}`));
      }

      if (portfolioMatch) {
        const vendorKey = `${portfolioMatch[1]}:${portfolioMatch[2]}`;
        const nextCount = (vendorPortfolioCounts.get(vendorKey) || 0) + 1;

        if (nextCount > MAX_VENDOR_PORTFOLIO_IMAGES) {
          return callback(
            new Error(
              `A vendor can have at most ${MAX_VENDOR_PORTFOLIO_IMAGES} portfolio images`,
            ),
          );
        }

        vendorPortfolioCounts.set(vendorKey, nextCount);
      }

      callback(null, true);
    },
  }).any();
};

const pageUpload = (req, res, next) => {
  createPageUpload()(req, res, (error) => {
    if (!error) return next();

    const messages = {
      LIMIT_FILE_SIZE: 'Each image must be 10 MB or smaller',
      LIMIT_FILE_COUNT: `A page update can upload at most ${MAX_PAGE_UPLOAD_FILES} files at once`,
    };

    return res.status(400).json({
      success: false,
      message: messages[error.code] || error.message || 'Image upload failed',
    });
  });
};

const validateVendorPortfolioTotals = (req, res, next) => {
  let data;

  try {
    data = req.body?.data ? JSON.parse(req.body.data) : {};
  } catch {
    // Controller handles invalid JSON formatting errors gracefully
    return next();
  }

  const uploadedCounts = new Map();
  (req.files || []).forEach((file) => {
    const match = file.fieldname.match(
      /^otherVendor(\d+)_vendor(\d+)_portfolio\d+$/,
    );
    if (!match) return;

    const vendorKey = `${match[1]}:${match[2]}`;
    uploadedCounts.set(vendorKey, (uploadedCounts.get(vendorKey) || 0) + 1);
  });

  const sections = Array.isArray(data.otherVendors) ? data.otherVendors : [];
  for (const [vendorKey, uploadedCount] of uploadedCounts) {
    const [sectionIndex, vendorIndex] = vendorKey.split(':').map(Number);
    const existingImages =
      sections[sectionIndex]?.vendors?.[vendorIndex]?.portfolioImages;
    const existingCount = Array.isArray(existingImages)
      ? existingImages.length
      : 0;

    if (existingCount + uploadedCount > MAX_VENDOR_PORTFOLIO_IMAGES) {
      return res.status(400).json({
        success: false,
        message: `A vendor can have at most ${MAX_VENDOR_PORTFOLIO_IMAGES} portfolio images`,
      });
    }
  }

  next();
};

// ==========================================
// HOME PAGE ROUTES
// ==========================================

// Static & Lookup GET Routes
router.get('/all', getAllHomePages);
router.get('/stats', getHomePageStats);
router.get('/vendor/:vendorSlug', getVendorBySlug);
router.get('/slug/:slug', getHomePageBySlug);
// FIX: was getHomePageLocation (undefined) — imported name is getHomePageByLocation
router.get('/location/:cityId', getHomePageByLocation);

// Global & Bulk Action Routes (MUST BE BEFORE /:id)
router.post('/create', adminAuth, pageUpload, validateVendorPortfolioTotals, createHomePage);
router.delete('/bulk/delete', adminAuth, bulkDeleteHomePages);

// Home Page Block Management Routes
router.post('/:id/blocks', adminAuth, singleImageUpload.single('image'), addBlock);
router.put('/:id/blocks/:blockId', adminAuth, singleImageUpload.single('image'), updateBlock);
router.delete('/:id/blocks/:blockId', adminAuth, deleteBlock);

// Home Page Review Management Routes
router.post('/:id/reviews', adminAuth, addReview);
router.put('/:id/reviews/:reviewId', adminAuth, updateReview);
router.delete('/:id/reviews/:reviewId', adminAuth, deleteReview);
router.patch('/:id/reviews/:reviewId/display', adminAuth, toggleReviewDisplay);

// Specific Home Page ID Modifications
router.put('/:id', adminAuth, pageUpload, validateVendorPortfolioTotals, updateHomePage);
router.patch('/:id/status', adminAuth, updateHomePageStatus);
router.post('/:id/duplicate', adminAuth, duplicateHomePage);
router.delete('/:id', adminAuth, deleteHomePage);


// ==========================================
// SERVICE PAGE ROUTES
// ==========================================

// Static & Lookup GET Routes
router.get('/service/all', getAllServicePages);
// TODO: getServicePageStats does not exist in servicePageController.js yet.
// router.get('/service/stats', getServicePageStats);
// TODO: searchServicePages does not exist in servicePageController.js yet.
// router.get('/service/search', searchServicePages);
// TODO: getServiceVendorBySlug does not exist in servicePageController.js yet.
// router.get('/service/vendor/:vendorSlug', getServiceVendorBySlug);
router.get('/service/slug-url/:slugUrl', getServicePageByBasicInfoSlug);
router.get('/service/slug/:slug', getServicePageBySlug);
// TODO: getServicePageByLocation does not exist in servicePageController.js yet.
// router.get('/service/location/:cityId', getServicePageByLocation);

// Global & Bulk Action Routes (MUST BE BEFORE /service/:id)
router.post('/service/create', adminAuth, pageUpload, validateVendorPortfolioTotals, createServicePage);
router.delete('/service/bulk/delete', adminAuth, bulkDeleteServicePages);

// Service Page Review Management Routes
router.post('/service/:id/reviews', adminAuth, addServiceReview);
// TODO: updateServiceReview does not exist in servicePageController.js yet.
// router.put('/service/:id/reviews/:reviewId', adminAuth, updateServiceReview);
router.delete('/service/:id/reviews/:reviewId', adminAuth, deleteServiceReview);
// TODO: toggleServiceReviewDisplay does not exist in servicePageController.js yet.
// router.patch('/service/:id/reviews/:reviewId/display', adminAuth, toggleServiceReviewDisplay);

// Specific Service Page ID Modifications
router.get('/service/:id', getServicePageById);
router.put('/service/:id', adminAuth, pageUpload, validateVendorPortfolioTotals, updateServicePage);
// TODO: updateServicePageStatus does not exist in servicePageController.js yet.
// router.patch('/service/:id/status', adminAuth, updateServicePageStatus);
router.delete('/service/:id', adminAuth, deleteServicePage);


// ==========================================
// CATCH-ALL ROUTE (MUST BE VERY LAST)
// ==========================================
router.get('/:id', getHomePageById);

export default router;