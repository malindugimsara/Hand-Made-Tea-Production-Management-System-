import express from 'express';

import {
    saveFactorySample,
    saveCollectorSample,
    getDailyReport,
    deleteRecord,
    updateRecord,
    checkLoftLeafDateConflicts,
    fixLoftLeafDates,
} from '../controllers/loftLeafController.js';
import { authorizeRoles, verifyToken } from '../../middleware/auth.js';

const factoryLoftLeafRouter = express.Router();

// Standard section routes
factoryLoftLeafRouter.post('/factory', verifyToken, authorizeRoles('Admin', 'User'), saveFactorySample);
factoryLoftLeafRouter.post('/collector', verifyToken, authorizeRoles('Admin', 'User'), saveCollectorSample);
factoryLoftLeafRouter.get('/report', verifyToken, authorizeRoles('Admin', 'User', 'Viewer', 'Developer'), getDailyReport);
factoryLoftLeafRouter.put('/:id', verifyToken, authorizeRoles('Admin', 'User'), updateRecord); // Edit Function 
factoryLoftLeafRouter.delete('/:id', verifyToken, authorizeRoles('Admin', 'User'), deleteRecord); // Delete Function 

// Developer-only Date Fixer routes with pre-save conflict detection
factoryLoftLeafRouter.post('/check-date-conflicts', verifyToken, authorizeRoles('Developer'), checkLoftLeafDateConflicts);
factoryLoftLeafRouter.post('/fix-date-apply', verifyToken, authorizeRoles('Developer'), fixLoftLeafDates);

export default factoryLoftLeafRouter;
