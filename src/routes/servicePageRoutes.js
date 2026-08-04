import express from "express";

import {
  createServicePage,
  getServicePageByBasicInfoSlug,
  getAllServicePages,
  getServicePageById,
  updateServicePage,
  deleteServicePage
} from "../controller/pages/servicePageController.js";


const router = express.Router();


// Public service page by slug
router.get(
  "/slug/:slugUrl",
  getServicePageByBasicInfoSlug
);


// Admin CRUD
router.post(
  "/",
  createServicePage
);


router.get(
  "/",
  getAllServicePages
);


router.get(
  "/:id",
  getServicePageById
);


router.put(
  "/:id",
  updateServicePage
);


router.delete(
  "/:id",
  deleteServicePage
);


export default router;