import express from 'express';
import { getActivityLogs, getActivityLogFilters } from '../controllers/activityLogController.js';
import { verifyToken, authorizeRoles } from '../../middleware/auth.js';

const activityLogRoutes = express.Router();

// Restrict Activity Log access to Developer role only
activityLogRoutes.use(verifyToken, authorizeRoles('Developer'));

activityLogRoutes.get('/', getActivityLogs);
activityLogRoutes.get('/filters', getActivityLogFilters);

export default activityLogRoutes;
