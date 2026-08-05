import express from "express";
import upload from "../middleware/upload.js";
import { adminAuth } from "../middleware/adminAuth.js";

import {
  getAllMentors,
  createMentor,
  updateMentor,
  deleteMentor,
} from "../controller/course/mentorController.js";

const router = express.Router();

router.get("/", getAllMentors);

router.post("/", adminAuth, createMentor);

router.put("/:id", adminAuth, updateMentor);

router.delete("/:id", adminAuth, deleteMentor);


export default router;