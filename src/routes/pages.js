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

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 20,
  },
});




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
router.post('/create', adminAuth, upload.any(), createHomePage);
router.put('/:id', adminAuth, upload.any(), updateHomePage);
router.patch('/:id/status', adminAuth, updateHomePageStatus);
router.delete('/:id', adminAuth, deleteHomePage);
router.delete('/bulk/delete', adminAuth, bulkDeleteHomePages);
router.post('/:id/duplicate', adminAuth, duplicateHomePage);

// Home Page Block Management Routes
router.post('/:id/blocks', adminAuth, upload.single('image'), addBlock);
router.put(
  '/:id/blocks/:blockId',
  adminAuth,
  upload.single('image'),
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
router.post('/service/create', adminAuth, upload.any(), createServicePage);
router.put('/service/:id', adminAuth, upload.any(), updateServicePage);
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