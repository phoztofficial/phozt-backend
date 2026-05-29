import express from 'express';
import {
  createPublicLead,
  getAllPublicLeads,
  getPublicLeadById,
  updatePublicLead,
  deletePublicLead,
} from '../controller/leads/publicLeadController.js';

const router = express.Router();

router.post('/public-lead', createPublicLead);
router.get('/public-lead/:id', getPublicLeadById);
router.get('/public-leads', getAllPublicLeads);
router.put('/public-lead/:id', updatePublicLead);
router.delete('/public-lead/:id', deletePublicLead);

export default router;
