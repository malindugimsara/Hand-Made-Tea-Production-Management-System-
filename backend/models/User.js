import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  
  role: { 
    type: String, 
    enum: ['Admin', 'User', 'Viewer', 'Developer'], 
    default: 'User' 
  },

  
  allowedPaths: { 
    type: [String], 
    default: [] 
  },

  
  allowedPages: {
    type: [String],
    default: []
  },

  tokenVersion: {
    type: Number,
    default: 0
  },

  seenNewYearGreetingYear: {
    type: Number,
    default: 0
  }
}, { timestamps: true }); 

UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model('User', UserSchema);