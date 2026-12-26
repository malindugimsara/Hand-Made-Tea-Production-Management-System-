import express from 'express';
import { getAdminExecutiveOverview } from '../controllers/adminOverviewController.js';

const adminRouter = express.Router();

adminRouter.get('/overview', getAdminExecutiveOverview);

export default adminRouter;
