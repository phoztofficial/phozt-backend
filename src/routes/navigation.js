import express from 'express';
import multer from 'multer';
import { adminAuth } from '../middleware/adminAuth.js';
import {
  createNavigationService,
  getAllNavigationServices,
  getAllNavigationWithSubServices,
  updateNavigationService,
  deleteNavigationService,
  getServiceStats,
} from '../controller/Header/navigationController.js';


// Updated import path for subServiceController functions
import {
  createSubService,
  getAllSubServices,
  getSubServiceById,
  getSubServiceBySlug,
  getSubServicesByNavigation,
  updateSubService,
  deleteSubService,
} from '../controller/pages/subServiceController.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// --- Navigation Service Routes ---
router.post('/navigation-create', adminAuth, createNavigationService);
router.get('/navigation-get-all', getAllNavigationServices);
router.put('/navigation-update/:id', adminAuth, updateNavigationService);
router.delete('/navigation-delete/:id', adminAuth, deleteNavigationService);
router.get('/service-stats', getServiceStats);

// --- Sub Service Routes ---
router.post(
  '/subservice-create',
  adminAuth,
  upload.any(),
  createSubService
);

router.get('/subservice-get-all', getAllSubServices);
router.get('/subservice-by-navigation/:navigationId', getSubServicesByNavigation);
router.get('/subservice-by-slug/:slugUrl', getSubServiceBySlug);
router.get('/subservice/:id', adminAuth, getSubServiceById);

router.put(
  '/subservice-update/:id',
  adminAuth,
  upload.any(),
  updateSubService
);

router.delete('/subservice-delete/:id', adminAuth, deleteSubService);

// --- Combined / Aggregated Routes ---
router.get('/navigation-full', getAllNavigationWithSubServices);

export default router;