// [SERVER] /Users/personal/Desktop/Phozt-server/phozt-backend/src/routes/mentor.js
import express from "express";
import { adminAuth } from "../middleware/adminAuth.js";
import {
  getAllMentors,
  createMentor,
  updateMentor,
  deleteMentor,
} from "../controller/course/mentorController.js";

const router = express.Router();

router.get("/", getAllMentors); // public — Next.js reads this too
router.post("/", adminAuth, createMentor);
router.put("/:id", adminAuth, updateMentor);
router.delete("/:id", adminAuth, deleteMentor);

export default router;