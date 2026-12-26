import express from 'express';
import {
  analyzeReport,
  analyzeUploadedReport,
  chatUploadedReport,
} from '../controllers/aiController.js';

const aiRouter = express.Router();

aiRouter.post('/analyze-report', analyzeReport);
aiRouter.post('/analyze-upload', analyzeUploadedReport);
aiRouter.post('/chat-upload', chatUploadedReport);

export default aiRouter;
