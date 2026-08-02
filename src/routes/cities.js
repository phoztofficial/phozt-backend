import express from "express";
import multer from "multer";
import { adminAuth } from "../middleware/adminAuth.js";

import {
  createCity,
  getAllCities,
  getCityById,
  updateCity,
  deleteCity,
  addAreaToCity,
  updateAreaInCity,
  deleteAreaFromCity,
  getAreasByCity,
  getStatistics,
  getCitiesWithPagination,
  toggleCityStatus,
  getCitiesByPinCode,
  getCitiesByStatus,
  getActiveCities,
  searchCities,
  bulkUpdateCitiesStatus,
  getPublicActiveCities,
  publicSearchCities,
  getPublicCityById,
  getPublicAreasByCity,
  detectUserCity,
  detectCity,
} from "../controller/cities/cityController.js";

const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({ storage });

/* -------------------------------------------------------------------------- */
/*                               City CRUD APIs                               */
/* -------------------------------------------------------------------------- */

// Create new city
router.post(
  "/create-city",
  adminAuth,
  upload.single("cityImage"),
  createCity
);

// Get all cities
router.get("/all-cities", getAllCities);

// Get cities with pagination
router.get("/cities-paginated", getCitiesWithPagination);

// Get city by ID
router.get("/city/:id", getCityById);

router.post("/detect-city", detectCity);
router.get("/detect-user-city", detectUserCity);
// Update city
router.put(
  "/update-city/:id",
  adminAuth,
  upload.single("cityImage"),
  updateCity
);

// Delete city
router.delete("/delete-city/:id", adminAuth, deleteCity);

// Toggle city status
router.patch("/toggle-city-status/:id", adminAuth, toggleCityStatus);

// Get cities by pin code
router.get("/cities-by-pincode/:pincode", getCitiesByPinCode);

// Get cities by status
router.get("/cities-by-status/:status", getCitiesByStatus);

// Get active cities
router.get("/active-cities", getActiveCities);

// Search cities
router.get("/search-cities", searchCities);

// Bulk update city status
router.put("/bulk-update-status", adminAuth, bulkUpdateCitiesStatus);

/* -------------------------------------------------------------------------- */
/*                                Area Routes                                 */
/* -------------------------------------------------------------------------- */

// Add area
router.post("/city/:cityId/add-area", adminAuth, addAreaToCity);

// Get all areas
router.get("/city/:cityId/areas", getAreasByCity);

// Update area
router.put(
  "/city/:cityId/update-area/:areaId",
  adminAuth,
  updateAreaInCity
);

// Delete area
router.delete(
  "/city/:cityId/delete-area/:areaId",
  adminAuth,
  deleteAreaFromCity
);

/* -------------------------------------------------------------------------- */
/*                               Statistics API                               */
/* -------------------------------------------------------------------------- */

// Dashboard statistics
router.get("/city-statistics", getStatistics);

/* -------------------------------------------------------------------------- */
/*                               Public Routes                                */
/* -------------------------------------------------------------------------- */

// Public active cities
router.get("/public-active-cities", getPublicActiveCities);

// Public search
router.get("/search-public", publicSearchCities);

// Public city by ID
router.get("/public-city/:id", getPublicCityById);

// Public areas
router.get("/public-city/:id/areas", getPublicAreasByCity);

export default router;