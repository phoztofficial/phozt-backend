// [SERVER] /Users/personal/Desktop/Phozt-server/phozt-backend/src/routes/course.js
import express from "express";
import { adminAuth } from "../middleware/adminAuth.js";
import {
  getAllCourses,
  createCourse,
  updateCourse,
  deleteCourse,
} from "../controller/course/courseController.js";

const router = express.Router();

router.get("/", getAllCourses); // public — Next.js reads this too
router.post("/", adminAuth, createCourse);
router.put("/:id", adminAuth, updateCourse);
router.delete("/:id", adminAuth, deleteCourse);

export default router;