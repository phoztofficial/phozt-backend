import express from "express";
import { adminAuth } from "../middleware/adminAuth.js";
import City from "../model/cityModel.js"; // Add this import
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
  getPublicAreasByCity
} from "../controller/cities/cityController.js";

const router = express.Router();

// **City CRUD Operations** (all require admin authentication)

// Create new city
router.post("/create-city", adminAuth, createCity); // ✅

// Get all cities
router.get("/all-cities", getAllCities); // ✅

// Get cities with pagination
router.get("/cities-paginated", getCitiesWithPagination); // ✅

// Get city by ID
router.get("/city/:id", getCityById); // ✅

// Update city
router.put("/update-city/:id", adminAuth, updateCity); // ✅

// Delete city
router.delete("/delete-city/:id", adminAuth, deleteCity); // ✅

// Toggle city status (active/inactive)
router.patch("/toggle-city-status/:id", adminAuth, toggleCityStatus); // ✅

// Get cities by pin code
router.get("/cities-by-pincode/:pincode", getCitiesByPinCode); // ✅

// Get cities by status (active/inactive)
router.get("/cities-by-status/:status", getCitiesByStatus); // ✅

// Get active cities only (for dropdowns) - PUBLIC ROUTE
router.get("/active-cities", getActiveCities); // ✅ No adminAuth for public access

// Search cities by name
router.get("/search-cities", searchCities); // ✅

// Bulk update cities status
router.put("/bulk-update-status", adminAuth, bulkUpdateCitiesStatus); // ✅

// **Area Operations within Cities** (nested routes)

// Add area to a city
router.post("/city/:cityId/add-area", adminAuth, addAreaToCity); // ✅

// Get all areas of a city
router.get("/city/:cityId/areas", getAreasByCity); // ✅

// Update area in a city
router.put("/city/:cityId/update-area/:areaId", adminAuth, updateAreaInCity); // ✅

// Delete area from a city
router.delete("/city/:cityId/delete-area/:areaId", adminAuth, deleteAreaFromCity); // ✅

// **Statistics & Dashboard**
router.get("/city-statistics", getStatistics); // ✅

// **Public Routes** (No authentication required)

// Public get active cities
router.get("/public-active-cities", getPublicActiveCities);

// Public search cities
router.get("/search-public", publicSearchCities);

// Public get city by ID
router.get("/public-city/:id", getPublicCityById);

// Public get areas by city ID
router.get("/public-city/:id/areas", getPublicAreasByCity);

export default router;