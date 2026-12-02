import ActivityLog from '../models/ActivityLog.js';
import { paginate } from '../../utils/paginate.js';
import { escapeRegex, isValidDate } from '../../utils/sanitize.js';

// @desc    Get paginated system activity logs with filters
// @route   GET /api/activity-logs
// @access  Private (Admin, Developer)
export const getActivityLogs = async (req, res) => {
  try {
    const {
      username,
      action,
      section,
      search,
      startDate,
      endDate,
      page,
      limit,
    } = req.query;

    const filter = {};

    if (username && username.trim()) {
      filter.username = { $regex: new RegExp(escapeRegex(username.trim()), 'i') };
    }

    if (action && action !== 'ALL') {
      filter.action = action.toUpperCase();
    }

    if (section && section !== 'ALL') {
      filter.section = section;
    }

    if (search && search.trim()) {
      const safeSearch = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { username: safeSearch },
        { module: safeSearch },
        { section: safeSearch },
        { endpoint: safeSearch },
        { recordId: safeSearch },
      ];
    }

    if (startDate || endDate) {
      const dateRange = {};
      if (startDate && isValidDate(startDate)) {
        dateRange.$gte = new Date(`${startDate}T00:00:00.000Z`);
      }
      if (endDate && isValidDate(endDate)) {
        dateRange.$lte = new Date(`${endDate}T23:59:59.999Z`);
      }
      if (Object.keys(dateRange).length > 0) {
        filter.createdAt = dateRange;
      }
    }

    const isExportAll = req.query.all === 'true';

    // Pass only pagination/export parameters to paginate.js so string regex/date overrides do not collide with Date TTL field
    const paginatedReq = {
      ...req,
      query: isExportAll
        ? { all: 'true' }
        : {
            page: page || '1',
            limit: limit || '25',
            paginate: 'true',
          },
    };

    return await paginate(ActivityLog, paginatedReq, res, {
      filter,
      dateField: 'createdAt',
      sort: { createdAt: -1 },
      defaultLimit: 25,
      maxLimit: 100,
      safeUnpaginatedLimit: 2000,
      wrapSuccessData: true,
    });
  } catch (error) {
    console.error('Error fetching activity logs:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch activity logs',
      error: error.message,
    });
  }
};

// @desc    Get distinct filter values (sections and usernames) for Activity Log UI
// @route   GET /api/activity-logs/filters
// @access  Private (Admin, Developer)
export const getActivityLogFilters = async (req, res) => {
  try {
    const [sections, usernames] = await Promise.all([
      ActivityLog.distinct('section'),
      ActivityLog.distinct('username'),
    ]);

    return res.status(200).json({
      success: true,
      sections: sections.filter(Boolean).sort(),
      usernames: usernames.filter(Boolean).sort(),
    });
  } catch (error) {
    console.error('Error fetching activity log filters:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch filter options',
      error: error.message,
    });
  }
};
