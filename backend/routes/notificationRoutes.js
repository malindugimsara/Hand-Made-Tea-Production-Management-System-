import express from 'express';
import {
  subscribe,
  unsubscribe,
  sendTestNotification,
} from '../controllers/notificationController.js';
import { verifyToken } from '../middleware/auth.js';

const notificationRoutes = express.Router();

// POST /api/notifications/subscribe - Register or update authenticated user's web push subscription
notificationRoutes.post('/subscribe', verifyToken, subscribe);

// POST /api/notifications/unsubscribe - Remove web push subscription
notificationRoutes.post('/unsubscribe', verifyToken, unsubscribe);

// POST /api/notifications/test - Send a test notification to the logged-in user
notificationRoutes.post('/test', verifyToken, sendTestNotification);

export default notificationRoutes;
