import express from 'express';
import { getAdminExecutiveOverview, getYearInReview } from '../controllers/adminOverviewController.js';

const adminRouter = express.Router();

adminRouter.get('/overview', getAdminExecutiveOverview);
adminRouter.get('/year-in-review', getYearInReview);

export default adminRouter;
