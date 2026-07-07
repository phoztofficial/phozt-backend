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


  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
} from '../controller/pages/homePageController.js';

// Service Page Controllers
import {
  createServicePage,
  getAllServicePages,
  getServicePageById,
  getServicePageBySlug,
  getServicePageByLocation,
  getServicePageByBasicInfoSlug,
  updateServicePage,
  updateServicePageStatus,
  deleteServicePage,
  bulkDeleteServicePages,
  getServiceVendorBySlug,
  getServicePageStats,
  duplicateServicePage,
  addServiceReview,
  updateServiceReview,
  deleteServiceReview,
  toggleServiceReviewDisplay,
} from '../controller/pages/servicePageController.js';

const router = express.Router();

const MAX_IMAGE_FILE_SIZE = 10 * 1024 * 1024;
const MAX_PAGE_UPLOAD_FILES = 250;
const MAX_VENDOR_PORTFOLIO_IMAGES = 50;

// Configure multer for memory storage. A fresh instance is created per request
// so portfolio counts cannot leak between concurrent uploads.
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
    // The controllers already return the canonical invalid-JSON response.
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




// =====================
// EVENT ROUTES
// =====================
router.post('/events', adminAuth, createEvent);
router.get('/events', getAllEvents);
router.get('/events/:id', getEventById);
router.put('/events/:id', adminAuth, updateEvent);
router.delete('/events/:id', adminAuth, deleteEvent);

// =====================
// HOME PAGE ROUTES
// =====================

// Home Page CRUD Routes
router.get('/all', getAllHomePages);
router.get('/stats', getHomePageStats);

// ✅ VENDOR ROUTES - MUST COME BEFORE :id ROUTES
router.get('/vendor/:vendorSlug', getVendorBySlug); 

// Other homepage routes
router.get('/slug/:slug', getHomePageBySlug);
router.get('/location/:cityId', getHomePageByLocation);

// Home Page POST, PUT, DELETE routes
router.post('/create', adminAuth, pageUpload, validateVendorPortfolioTotals, createHomePage);
router.put('/:id', adminAuth, pageUpload, validateVendorPortfolioTotals, updateHomePage);
router.patch('/:id/status', adminAuth, updateHomePageStatus);
router.delete('/:id', adminAuth, deleteHomePage);
router.delete('/bulk/delete', adminAuth, bulkDeleteHomePages);
router.post('/:id/duplicate', adminAuth, duplicateHomePage);

// Home Page Block Management Routes
router.post('/:id/blocks', adminAuth, singleImageUpload.single('image'), addBlock);
router.put(
  '/:id/blocks/:blockId',
  adminAuth,
  singleImageUpload.single('image'),
  updateBlock
);
router.delete('/:id/blocks/:blockId', adminAuth, deleteBlock);

// Home Page Review Management Routes
router.post('/:id/reviews', adminAuth, addReview);
router.put('/:id/reviews/:reviewId', adminAuth, updateReview);
router.delete('/:id/reviews/:reviewId', adminAuth, deleteReview);
router.patch('/:id/reviews/:reviewId/display', adminAuth, toggleReviewDisplay);

// =====================
// SERVICE PAGE ROUTES
// =====================

// Service Page CRUD Routes
router.get('/service/all', getAllServicePages);
router.get('/service/stats', getServicePageStats);

// ✅ SERVICE VENDOR ROUTE - MUST COME BEFORE SERVICE :id ROUTE
router.get('/service/vendor/:vendorSlug', getServiceVendorBySlug);

// Other service page routes
router.get('/service/:id', getServicePageById);
router.get('/service/slug/:slug', getServicePageBySlug);
router.get('/service/location/:cityId', getServicePageByLocation);
router.get('/service/slug-url/:slugUrl', getServicePageByBasicInfoSlug);

// Service Page POST, PUT, DELETE routes
router.post('/service/create', adminAuth, pageUpload, validateVendorPortfolioTotals, createServicePage);
router.put('/service/:id', adminAuth, pageUpload, validateVendorPortfolioTotals, updateServicePage);
router.patch('/service/:id/status', adminAuth, updateServicePageStatus);
router.delete('/service/:id', adminAuth, deleteServicePage);
router.delete('/service/bulk/delete', adminAuth, bulkDeleteServicePages);
router.post('/service/:id/duplicate', adminAuth, duplicateServicePage);

// Service Page Review Management Routes
router.post('/service/:id/reviews', adminAuth, addServiceReview);
router.put('/service/:id/reviews/:reviewId', adminAuth, updateServiceReview);
router.delete('/service/:id/reviews/:reviewId', adminAuth, deleteServiceReview);
router.patch(
  '/service/:id/reviews/:reviewId/display',
  adminAuth,
  toggleServiceReviewDisplay
);

// =====================
// CATCH-ALL ROUTES (MUST BE LAST)
// =====================

// ✅ This should be THE VERY LAST ROUTE
router.get('/:id', getHomePageById);

export default router;
