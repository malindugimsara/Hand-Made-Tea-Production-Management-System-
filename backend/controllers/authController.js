import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { recordActivity } from '../middleware/activityLogger.js';

// Login User
export const loginUser = async (req, res) => {
  try {
    const { username, password } = req.body;

    // 1. Find user
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ message: "Incorrect username", field: "username" });
    }

    // 2. Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Incorrect password", field: "password" });
    }

    // 3. Generate JWT containing the user ID, Role, allowedPaths, allowedPages, and tokenVersion
    const token = jwt.sign(
      { 
          id: user._id, 
          role: user.role, 
          name: user.username,
          allowedPaths: user.allowedPaths,
          allowedPages: user.allowedPages || [],
          tokenVersion: user.tokenVersion || 0
      }, 
      process.env.JWT_KEY, 
      { expiresIn: '8h' } // Token expires in 8 hours (revocable anytime via tokenVersion)
    );

    recordActivity({
      userId: user._id.toString(),
      username: user.username,
      role: user.role,
      action: 'LOGIN',
      section: 'Auth',
      module: 'User Login',
      method: 'POST',
      endpoint: '/api/auth/login',
      recordId: user._id.toString(),
      statusCode: 200,
      payload: { username: user.username },
      req,
    });

    res.status(200).json({ 
      message: "Login successful", 
      token, 
      role: user.role, 
      username: user.username,
      allowedPaths: user.allowedPaths,
      allowedPages: user.allowedPages,
      seenNewYear2027: user.seenNewYearGreetingYear === 2027
    });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// Logout User (Revoke token by incrementing tokenVersion on server)
export const logoutUser = async (req, res) => {
  try {
    if (req.user && req.user.id) {
      await User.findByIdAndUpdate(req.user.id, { $inc: { tokenVersion: 1 } });
      recordActivity({
        userId: req.user.id,
        username: req.user.name || 'Unknown',
        role: req.user.role || 'Unknown',
        action: 'LOGOUT',
        section: 'Auth',
        module: 'User Logout',
        method: 'POST',
        endpoint: '/api/auth/logout',
        recordId: req.user.id,
        statusCode: 200,
        payload: null,
        req,
      });
    }
    res.status(200).json({ success: true, message: "Logged out successfully. Token invalidated." });
  } catch (error) {
    console.error("Logout Error:", error);
    res.status(500).json({ error: "Server error during logout." });
  }
};

// Mark New Year 2027 splash as seen once for the authenticated user
export const markNewYearGreetingSeen = async (req, res) => {
  try {
    if (req.user?.id) {
      await User.findByIdAndUpdate(req.user.id, { $set: { seenNewYearGreetingYear: 2027 } });
    }
    res.status(200).json({ success: true });
  } catch (error) {
    console.error("New Year Greeting Flag Error:", error);
    res.status(500).json({ success: false, message: "Failed to save greeting status." });
  }
};