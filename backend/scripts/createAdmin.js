const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const User = require('../models/User');

const seedAdmin = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/quizforge';
    await mongoose.connect(mongoUri);
    console.log('[Seed] Connected to MongoDB.');

    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@quizforge.com').toLowerCase();
    const adminName = process.env.ADMIN_NAME || 'System Administrator';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!Secure';

    let admin = await User.findOne({ email: adminEmail }).select('+password');
    if (admin) {
      admin.name = adminName;
      admin.password = adminPassword;
      admin.role = 'admin';
      admin.isActive = true;
      await admin.save();
      console.log(`[Seed] Admin user password reset successfully for: ${adminEmail}`);
      process.exit(0);
    }

    admin = await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      isActive: true,
      isFirstLogin: false,
    });

    console.log(`==================================================`);
    console.log(`✅ Admin Account Created Successfully!`);
    console.log(`Name: ${admin.name}`);
    console.log(`Email: ${admin.email}`);
    console.log(`Role: ${admin.role}`);
    console.log(`==================================================`);

    process.exit(0);
  } catch (error) {
    console.error('[Seed Error] Failed to create admin user:', error.message);
    process.exit(1);
  }
};

seedAdmin();
