import webpush from 'web-push';
import cron from 'node-cron';
import Subscription from '../models/Subscription.js';
import User from '../models/User.js';
import { Production } from '../models/Production.js';

// Initialize Web Push VAPID credentials
const initWebPush = () => {
  const { EMAIL, PUBLIC_VAPID_KEY, PRIVATE_VAPID_KEY } = process.env;
  if (EMAIL && PUBLIC_VAPID_KEY && PRIVATE_VAPID_KEY) {
    try {
      webpush.setVapidDetails(EMAIL, PUBLIC_VAPID_KEY, PRIVATE_VAPID_KEY);
    } catch (err) {
      console.error('[WebPush] VAPID configuration error:', err.message);
    }
  } else {
    console.warn('[WebPush] VAPID keys missing in environment. Push notifications disabled.');
  }
};

initWebPush();

const isViewerRole = (role) => {
  const r = String(role || '').trim().toLowerCase();
  return r === 'viewer' || r === 'view';
};

const isFullAccessRole = (role) => {
  const r = String(role || '').trim().toLowerCase();
  return r === 'admin' || r === 'developer';
};

/**
 * Send push notification to a single subscriber.
 * Automatically removes stale/expired subscriptions (HTTP 404 / 410).
 */
export const sendPushNotification = async (subscription, payload) => {
  try {
    const pushTarget = {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: subscription.keys?.p256dh,
        auth: subscription.keys?.auth,
      },
    };
    const stringPayload = typeof payload === 'string' ? payload : JSON.stringify(payload);
    await webpush.sendNotification(pushTarget, stringPayload);
    return true;
  } catch (error) {
    // 404 (Not Found) or 410 (Gone) indicates client unsubscribed or push token expired
    if (error.statusCode === 410 || error.statusCode === 404) {
      console.log(`[WebPush] Removing expired subscription: ${subscription.endpoint}`);
      await Subscription.deleteOne({ endpoint: subscription.endpoint }).catch(() => {});
    } else {
      console.error(
        `[WebPush] Failed to deliver push notification (Status: ${error.statusCode || 'N/A'}):`,
        error.message
      );
    }
    return false;
  }
};

/**
 * Send push notifications to subscribers matching a query filter (e.g. role or section).
 */
export const sendPushToRole = async (filter, payload) => {
  try {
    const subscriptions = await Subscription.find(filter).lean();
    if (!subscriptions.length) return 0;

    const deliveryPromises = subscriptions.map((sub) => sendPushNotification(sub, payload));
    const results = await Promise.all(deliveryPromises);
    return results.filter(Boolean).length;
  } catch (err) {
    console.error('[WebPush] Error delivering role-targeted notifications:', err.message);
    return 0;
  }
};

/**
 * Send push notifications ONLY to subscribers who:
 * 1) Have access to `sectionKey` (e.g. 'packing' or 'handmade', or Admin / Developer role), AND
 * 2) Are NOT Viewers (role !== 'Viewer' / 'view').
 * Cross-checks live User permissions in DB when userId is present.
 */
export const sendPushToSectionUsers = async (sectionKey, payload) => {
  try {
    const targetSection = String(sectionKey || '').trim().toLowerCase();
    const subscriptions = await Subscription.find({}).lean();
    if (!subscriptions.length) return 0;

    const userIds = subscriptions
      .map((s) => s.userId)
      .filter(Boolean);

    const users = userIds.length
      ? await User.find({ _id: { $in: userIds } })
          .select('role allowedPaths')
          .lean()
      : [];

    const userMap = new Map(users.map((u) => [String(u._id), u]));

    const eligibleSubs = subscriptions.filter((sub) => {
      if (sub.userId) {
        const user = userMap.get(String(sub.userId));
        if (!user) return false;
        if (isViewerRole(user.role)) return false;
        if (isFullAccessRole(user.role)) return true;

        const paths = (user.allowedPaths || []).map((p) => String(p).trim().toLowerCase());
        return paths.includes(targetSection);
      }

      // Fallback for any legacy subscription without userId
      if (isViewerRole(sub.role) || String(sub.role || '').toLowerCase() === 'unknown') {
        return false;
      }
      if (isFullAccessRole(sub.role)) return true;

      const subSections = [
        ...(Array.isArray(sub.sections) ? sub.sections : []),
        sub.section,
      ]
        .filter(Boolean)
        .map((s) => String(s).trim().toLowerCase());

      return subSections.includes(targetSection);
    });

    if (!eligibleSubs.length) return 0;

    const deliveryPromises = eligibleSubs.map((sub) => sendPushNotification(sub, payload));
    const results = await Promise.all(deliveryPromises);
    return results.filter(Boolean).length;
  } catch (err) {
    console.error(`[WebPush] Error delivering notifications for section "${sectionKey}":`, err.message);
    return 0;
  }
};

/**
 * POST /api/notifications/subscribe
 * Register or update the authenticated user's web push subscription.
 */
export const subscribe = async (req, res) => {
  try {
    const { endpoint, keys, silent = false } = req.body;

    if (!endpoint || !keys || !keys.p256dh || !keys.auth) {
      return res.status(400).json({
        error: 'Invalid subscription payload. Endpoint and authentication keys are required.',
      });
    }

    const userRole = req.user?.role || 'Unknown';
    const userSections = Array.isArray(req.user?.allowedPaths)
      ? req.user.allowedPaths.map((s) => String(s).trim().toLowerCase())
      : [];

    if (isViewerRole(userRole)) {
      return res.status(403).json({
        error: 'Notifications are disabled for Viewer accounts.',
      });
    }

    const existing = await Subscription.findOne({ endpoint }).select('_id').lean();

    const subscriptionData = {
      endpoint,
      keys,
      role: userRole,
      section: userSections[0] || (isFullAccessRole(userRole) ? 'all' : 'general'),
      sections: userSections,
      userId: req.user?.id || null,
    };

    const savedSubscription = await Subscription.findOneAndUpdate(
      { endpoint },
      subscriptionData,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(201).json({
      success: true,
      message: 'Push subscription saved successfully.',
      subscriptionId: savedSubscription._id,
    });

    // Send instant welcome confirmation push only on fresh opt-in (not silent re-syncs)
    if (!existing && !silent) {
      const welcomePayload = {
        title: 'Notifications Enabled ✅',
        body: 'You will now receive alerts for transfers and daily dryer tasks.',
        data: { url: '/dashboard' },
      };
      sendPushNotification(savedSubscription, welcomePayload).catch(() => {});
    }
  } catch (error) {
    console.error('[NotificationController] Error saving subscription:', error);
    res.status(500).json({ error: 'Failed to save push subscription.' });
  }
};

/**
 * POST /api/notifications/unsubscribe
 * Delete a push subscription.
 */
export const unsubscribe = async (req, res) => {
  try {
    const { endpoint } = req.body;
    if (!endpoint) {
      return res.status(400).json({ error: 'Endpoint is required to unsubscribe.' });
    }

    await Subscription.deleteOne({ endpoint });
    res.status(200).json({ success: true, message: 'Unsubscribed successfully.' });
  } catch (error) {
    console.error('[NotificationController] Error unsubscribing:', error);
    res.status(500).json({ error: 'Failed to unsubscribe.' });
  }
};

/**
 * POST /api/notifications/test
 * Send a test push notification to the logged-in user's active device subscription(s).
 */
export const sendTestNotification = async (req, res) => {
  try {
    const subs = await Subscription.find({ userId: req.user?.id }).lean();
    if (!subs.length) {
      return res.status(404).json({
        message: 'No active push subscription found for your account. Enable notifications first.',
      });
    }

    const payload = {
      title: 'Test Notification 🔔',
      body: `Hello ${req.user?.name || 'User'}! Push notifications are working properly.`,
      data: { url: '/' },
    };

    const results = await Promise.all(subs.map((s) => sendPushNotification(s, payload)));
    const delivered = results.filter(Boolean).length;

    res.status(200).json({
      success: delivered > 0,
      delivered,
      message: delivered > 0 ? `Test notification sent (${delivered} device).` : 'Delivery failed.',
    });
  } catch (error) {
    console.error('[NotificationController] Test notification error:', error);
    res.status(500).json({ message: 'Failed to send test notification.' });
  }
};

/**
 * Check for pending (undried) dryer tasks scheduled up to today (Sri Lanka date)
 * and send notifications ONLY to non-Viewer users with 'handmade' access.
 */
export const checkAndSendDailyDryerNotifications = async () => {
  try {
    console.log('[Notification Cron] Checking for pending dryer tasks...');

    // Today's date in Asia/Colombo (YYYY-MM-DD)
    const todayDateStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date());
    const endOfTodayUTC = new Date(`${todayDateStr}T23:59:59.999Z`);

    // Match tasks due today or overdue that have NOT been dried yet
    const pendingTasks = await Production.find({
      expectedDryerDate: { $lte: endOfTodayUTC },
      $or: [
        { 'dryerDetails.dryerName': { $exists: false } },
        { 'dryerDetails.dryerName': null },
        { 'dryerDetails.dryerName': '' },
      ],
    })
      .select('date expectedDryerDate')
      .lean();

    if (pendingTasks.length > 0) {
      console.log(`[Notification Cron] Found ${pendingTasks.length} pending dryer task(s). Dispatching to Handmade section non-viewers...`);

      const payload = {
        title: 'Dryer Tasks Pending Today! 🍂',
        body: `You have ${pendingTasks.length} green leaf production batch(es) scheduled for drying. Please check H/T Factory.`,
        data: { url: '/green-leaf-form' },
      };

      const sentCount = await sendPushToSectionUsers('handmade', payload);
      console.log(`[Notification Cron] Daily dryer notifications delivered to ${sentCount} eligible subscriber(s).`);
    } else {
      console.log('[Notification Cron] No pending dryer tasks found.');
    }
  } catch (error) {
    console.error('[Notification Cron] Daily notification check failed:', error.message);
  }
};

/**
 * Register notification cron jobs.
 * Runs at 08:30 AM (Asia/Colombo) every day.
 */
export const startNotificationCron = () => {
  cron.schedule(
    '30 8 * * *',
    async () => {
      await checkAndSendDailyDryerNotifications();
    },
    { timezone: 'Asia/Colombo' }
  );
  console.log('[Notification Module] Daily dryer notification cron scheduled (08:30 AM Asia/Colombo daily).');
};

export default {
  subscribe,
  unsubscribe,
  sendTestNotification,
  sendPushNotification,
  sendPushToRole,
  sendPushToSectionUsers,
  checkAndSendDailyDryerNotifications,
  startNotificationCron,
};
