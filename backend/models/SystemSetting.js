import mongoose from 'mongoose';

const systemSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'global',
    },
    christmasMode: {
      type: Boolean,
      default: false,
    },
    seasonalTheme: {
      type: String,
      enum: ['normal', 'christmas', 'new_year_2027'],
      default: 'normal',
    },
    updatedBy: {
      type: String,
      default: 'System',
    },
  },
  { timestamps: true }
);

const SystemSetting = mongoose.model('SystemSetting', systemSettingSchema);

export default SystemSetting;
