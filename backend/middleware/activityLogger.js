import ActivityLog from '../system-report/models/ActivityLog.js';

const SENSITIVE_KEY_PATTERN = /password|passwd|pwd|token|secret|authorization|cookie|jwt|apikey|vapid|pin/i;
const MAX_SANITIZE_DEPTH = 5;
const MAX_ARRAY_ITEMS = 25;
const MAX_STRING_LENGTH = 500;

const ROUTE_MODULE_MAP = [
  { prefix: '/api/users', section: 'Users', module: 'User Management' },
  { prefix: '/api/auth', section: 'Auth', module: 'Authentication' },

  // Handmade Section
  { prefix: '/api/green-leaf', section: 'Handmade', module: 'Green Leaf' },
  { prefix: '/api/production-summary', section: 'Handmade', module: 'Production Summary' },
  { prefix: '/api/production', section: 'Handmade', module: 'Daily Production' },
  { prefix: '/api/labour', section: 'Handmade', module: 'Labour' },
  { prefix: '/api/dehydrator', section: 'Handmade', module: 'Dehydrator' },
  { prefix: '/api/cost-of-production', section: 'Handmade', module: 'Cost Of Production' },
  { prefix: '/api/raw-material-cost', section: 'Handmade', module: 'Raw Material Cost' },
  { prefix: '/api/selling-details', section: 'Handmade', module: 'Selling Details' },
  { prefix: '/api/handmade/transfers', section: 'Handmade', module: 'Handmade Transfers' },
  { prefix: '/api/loft-leaf', section: 'Handmade', module: 'Loft Leaf Count' },

  // Packing Section
  { prefix: '/api/local-sales', section: 'Packing', module: 'Local Sales' },
  { prefix: '/api/tea-center-issues', section: 'Packing', module: 'Tea Center Issues' },
  { prefix: '/api/packing/transfers', section: 'Packing', module: 'Packing Transfers' },
  { prefix: '/api/tea-receivedother', section: 'Packing', module: 'Other Tea Transactions' },
  { prefix: '/api/tea-received', section: 'Packing', module: 'Tea Grades Received' },
  { prefix: '/api/packing-stock', section: 'Packing', module: 'Packing Stock' },
  { prefix: '/api/raw-materials-in', section: 'Packing', module: 'Raw Materials In' },
  { prefix: '/api/restore-tea-stock', section: 'Packing', module: 'Restore Tea Stock' },

  // Factory Section
  { prefix: '/api/factory-balance', section: 'Factory', module: 'Factory Balance' },
  { prefix: '/api/factory-logs', section: 'Factory', module: 'Factory Logs' },
  { prefix: '/api/labour-output', section: 'Factory', module: 'Labour Output' },
  { prefix: '/api/stock-adjustment', section: 'Packing / Factory', module: 'Stock Adjustment' },
  { prefix: '/api/factory-packs', section: 'Factory', module: 'Factory Packs' },

  // Local Sale Section
  { prefix: '/api/summary', section: 'Local Sale', module: 'Daily Summary' },
  { prefix: '/api/issue-summary', section: 'Local Sale', module: 'Issue Type Summary' },
  { prefix: '/api/monthly-balance', section: 'Local Sale', module: 'Monthly Balance' },

  // Manufacturer Section
  { prefix: '/api/factory-loft-leaf', section: 'Manufacturer', module: 'Factory Loft Leaf' },
  { prefix: '/api/wither-leaf', section: 'Manufacturer', module: 'Wither Leaf' },
  { prefix: '/api/rolling-room-sheet', section: 'Manufacturer', module: 'Rolling Room Sheet' },
  { prefix: '/api/firing-section', section: 'Manufacturer', module: 'Firing Section' },
  { prefix: '/api/hydro-meters', section: 'Manufacturer', module: 'Hydro Meters' },
  { prefix: '/api/pdf-totals', section: 'Manufacturer', module: 'PDF Totals' },
  { prefix: '/api/tc5report', section: 'Manufacturer', module: 'TC5 Report' },
  { prefix: '/api/tc5manualreport', section: 'Manufacturer', module: 'TC5 Manual Report' },

  // System Report Section
  { prefix: '/api/system-updates', section: 'System Report', module: 'System Updates' },
  { prefix: '/api/system-invoices', section: 'System Report', module: 'System Invoices' },
  { prefix: '/api/system-audit', section: 'System Report', module: 'Data Audit' },
  { prefix: '/api/backup', section: 'System Report', module: 'System Backup' },
  { prefix: '/api/activity-logs', section: 'System Report', module: 'Activity Logs' },
];

/**
 * Recursively masks sensitive fields and bounds payload size so logs remain safe and compact.
 */
export const sanitizePayload = (value, depth = 0) => {
  if (value === null || value === undefined) return value;

  if (typeof value === 'string') {
    return value.length > MAX_STRING_LENGTH
      ? `${value.slice(0, MAX_STRING_LENGTH)}... [truncated]`
      : value;
  }

  if (typeof value !== 'object') return value;

  if (value instanceof Date) return value.toISOString();

  if (depth >= MAX_SANITIZE_DEPTH) return '[Max Depth Reached]';

  if (Array.isArray(value)) {
    const sliced = value.slice(0, MAX_ARRAY_ITEMS).map((item) => sanitizePayload(item, depth + 1));
    if (value.length > MAX_ARRAY_ITEMS) {
      sliced.push(`... (+${value.length - MAX_ARRAY_ITEMS} more items)`);
    }
    return sliced;
  }

  const sanitized = {};
  for (const [key, val] of Object.entries(value)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = sanitizePayload(val, depth + 1);
    }
  }
  return sanitized;
};

const resolveRouteMetadata = (cleanPath) => {
  const matched = ROUTE_MODULE_MAP.find((entry) => cleanPath.startsWith(entry.prefix));
  if (matched) return { section: matched.section, module: matched.module };

  const segments = cleanPath.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  const resource = segments[0] || 'System';
  const formatted = resource
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
  return { section: formatted, module: formatted };
};

const extractRecordIdFromPath = (cleanPath, matchedPrefix) => {
  const remainder = matchedPrefix
    ? cleanPath.slice(matchedPrefix.length).replace(/^\/+/, '')
    : cleanPath;
  if (!remainder) return '';
  const segments = remainder.split('/').filter(Boolean);
  // Prefer 24-char MongoDB ObjectId if present, otherwise pick a trailing identifier-like segment
  const objectIdSegment = segments.find((seg) => /^[a-f0-9]{24}$/i.test(seg));
  if (objectIdSegment) return objectIdSegment;

  const nonActionSegment = [...segments]
    .reverse()
    .find((seg) => !['register', 'trigger', 'status', 'accept', 'reject', 'complete'].includes(seg.toLowerCase()));
  return nonActionSegment || '';
};

const mapMethodToAction = (method) => {
  switch (method) {
    case 'POST':
      return 'CREATE';
    case 'PUT':
    case 'PATCH':
      return 'UPDATE';
    case 'DELETE':
      return 'DELETE';
    default:
      return null;
  }
};

const extractClientIp = (req) => {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || '';
};

/**
 * Non-blocking fire-and-forget helper to persist an activity log record.
 * Never throws or blocks the primary business operation.
 */
export const recordActivity = ({
  userId = null,
  username,
  role = 'Unknown',
  action,
  section,
  module,
  method,
  endpoint,
  recordId = '',
  statusCode = 200,
  payload = null,
  req = null,
}) => {
  setImmediate(async () => {
    try {
      const safePayload =
        payload && typeof payload === 'object' && Object.keys(payload).length > 0
          ? sanitizePayload(payload)
          : null;

      await ActivityLog.create({
        userId: userId || null,
        username: username || 'Unknown',
        role: role || 'Unknown',
        action,
        section,
        module,
        method,
        endpoint,
        recordId: recordId ? String(recordId) : '',
        statusCode,
        payload: safePayload,
        ipAddress: req ? extractClientIp(req) : '',
        userAgent: req ? String(req.headers?.['user-agent'] || '').slice(0, 300) : '',
      });
    } catch (err) {
      console.error('[ActivityLogger] Failed to write activity log:', err.message);
    }
  });
};

/**
 * Global Express middleware that captures successful authenticated mutations
 * (CREATE, UPDATE, DELETE) across all API routes without modifying individual controllers.
 */
export const activityLogger = (req, res, next) => {
  const action = mapMethodToAction(req.method);
  if (!action) return next();

  const cleanPath = (req.originalUrl || req.url || '').split('?')[0];

  // Login & Logout are explicitly logged in authController with verified user metadata
  if (
    !cleanPath.startsWith('/api/') ||
    cleanPath === '/api/auth/login' ||
    cleanPath === '/api/auth/logout' ||
    cleanPath.startsWith('/api/notifications/')
  ) {
    return next();
  }

  // Capture created/affected record ID transparently from JSON responses
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (body && typeof body === 'object') {
      const candidateId =
        body._id ||
        body.id ||
        body.data?._id ||
        body.data?.id ||
        body.record?._id ||
        body.filename ||
        '';
      if (candidateId) {
        res.locals._activityRecordId = String(candidateId);
      }
    }
    return originalJson(body);
  };

  res.on('finish', () => {
    // Only record successful mutations performed by an authenticated user
    if (res.statusCode < 200 || res.statusCode >= 300) return;
    if (!req.user || !req.user.name) return;

    const matchedRoute = ROUTE_MODULE_MAP.find((entry) => cleanPath.startsWith(entry.prefix));
    const { section, module } = resolveRouteMetadata(cleanPath);
    const recordId =
      res.locals._activityRecordId ||
      extractRecordIdFromPath(cleanPath, matchedRoute?.prefix);

    recordActivity({
      userId: req.user.id || null,
      username: req.user.name,
      role: req.user.role || 'Unknown',
      action,
      section,
      module,
      method: req.method,
      endpoint: cleanPath,
      recordId,
      statusCode: res.statusCode,
      payload: req.method === 'DELETE' ? null : req.body,
      req,
    });
  });

  next();
};
