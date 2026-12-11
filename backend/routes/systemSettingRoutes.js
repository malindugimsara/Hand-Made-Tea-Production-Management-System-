import express from 'express';
import SystemSetting from '../models/SystemSetting.js';
import { verifyToken, authorizeRoles } from '../middleware/auth.js';

const systemSettingRouter = express.Router();

// Public endpoint: Used by Login page and all users on load to fetch active seasonal theme
systemSettingRouter.get('/theme', async (req, res) => {
  try {
    const setting = await SystemSetting.findOne({ key: 'global' }).lean();
    res.status(200).json({
      christmasMode: Boolean(setting?.christmasMode),
      updatedAt: setting?.updatedAt || null,
    });
  } catch (error) {
    console.error('Error fetching system theme settings:', error);
    res.status(500).json({ message: 'Failed to load theme settings', christmasMode: false });
  }
});

// Developer-only endpoint: Toggle global Christmas Mode ON / OFF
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

      const updated = await SystemSetting.findOneAndUpdate(
        { key: 'global' },
        {
          $set: {
            christmasMode: enabled,
            updatedBy: req.user?.name || 'Developer',
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ).lean();

      res.status(200).json({
        message: enabled ? 'Christmas Mode enabled globally!' : 'Christmas Mode disabled.',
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
