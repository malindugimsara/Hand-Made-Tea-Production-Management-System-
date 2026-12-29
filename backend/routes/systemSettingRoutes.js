import express from 'express';
import SystemSetting from '../models/SystemSetting.js';
import { verifyToken, authorizeRoles } from '../middleware/auth.js';

const systemSettingRouter = express.Router();

const VALID_THEMES = ['normal', 'christmas', 'new_year_2027'];

const resolveTheme = (setting) => {
  if (setting?.seasonalTheme && VALID_THEMES.includes(setting.seasonalTheme)) {
    return setting.seasonalTheme;
  }
  return setting?.christmasMode ? 'christmas' : 'normal';
};

// Public endpoint: Used by Login page and all users on load to fetch active seasonal theme
systemSettingRouter.get('/theme', async (req, res) => {
  try {
    const setting = await SystemSetting.findOne({ key: 'global' }).lean();
    const seasonalTheme = resolveTheme(setting);
    res.status(200).json({
      seasonalTheme,
      christmasMode: seasonalTheme === 'christmas',
      updatedAt: setting?.updatedAt || null,
    });
  } catch (error) {
    console.error('Error fetching system theme settings:', error);
    res.status(500).json({
      message: 'Failed to load theme settings',
      seasonalTheme: 'normal',
      christmasMode: false,
    });
  }
});

// Developer-only endpoint: Set global seasonal theme ('normal' | 'christmas' | 'new_year_2027')
systemSettingRouter.put(
  '/seasonal-theme',
  verifyToken,
  authorizeRoles('Developer'),
  async (req, res) => {
    try {
      const { theme } = req.body;
      if (!VALID_THEMES.includes(theme)) {
        return res.status(400).json({
          message: `Invalid theme. Expected one of: ${VALID_THEMES.join(', ')}.`,
        });
      }

      const updated = await SystemSetting.findOneAndUpdate(
        { key: 'global' },
        {
          $set: {
            seasonalTheme: theme,
            christmasMode: theme === 'christmas',
            updatedBy: req.user?.name || req.user?.username || 'Developer',
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ).lean();

      const labelMap = {
        normal: 'Normal Mode restored.',
        christmas: 'Christmas Mode enabled globally!',
        new_year_2027: 'New Year 2027 Mode enabled globally!',
      };

      res.status(200).json({
        message: labelMap[theme],
        seasonalTheme: updated.seasonalTheme,
        christmasMode: updated.seasonalTheme === 'christmas',
        updatedBy: updated.updatedBy,
        updatedAt: updated.updatedAt,
      });
    } catch (error) {
      console.error('Error updating seasonal theme:', error);
      res.status(500).json({ message: 'Failed to update seasonal theme setting.' });
    }
  }
);

// Developer-only endpoint (backward-compatible): Toggle global Christmas Mode ON / OFF
systemSettingRouter.put(
  '/christmas-mode',
  verifyToken,
  authorizeRoles('Developer'),
  async (req, res) => {
    try {
      const { enabled } = req.body;
      if (typeof enabled !== 'boolean') {
        return res.status(400).json({ message: 'Invalid value. Expected boolean "enabled".' });
      }

      const nextTheme = enabled ? 'christmas' : 'normal';
      const updated = await SystemSetting.findOneAndUpdate(
        { key: 'global' },
        {
          $set: {
            christmasMode: enabled,
            seasonalTheme: nextTheme,
            updatedBy: req.user?.name || req.user?.username || 'Developer',
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ).lean();

      res.status(200).json({
        message: enabled ? 'Christmas Mode enabled globally!' : 'Christmas Mode disabled.',
        seasonalTheme: updated.seasonalTheme,
        christmasMode: Boolean(updated.christmasMode),
        updatedBy: updated.updatedBy,
        updatedAt: updated.updatedAt,
      });
    } catch (error) {
      console.error('Error updating Christmas Mode:', error);
      res.status(500).json({ message: 'Failed to update Christmas Mode setting.' });
    }
  }
);

export default systemSettingRouter;
