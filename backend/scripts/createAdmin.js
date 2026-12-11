
const dns = require('node:dns');

// 1. Configure Google DNS
dns.setServers(['8.8.8.8', '8.8.4.4']);

// 2. Load environment variables
const path = require('path');
require('dotenv').config({
  path: path.join(__dirname, '../.env')
});

// 3. Import dependencies
const mongoose = require('mongoose');
const User = require('../models/User');

// 4. Seed Admin Function
const seedAdmin = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
      throw new Error('MONGODB_URI is missing in .env');
    }

    await mongoose.connect(mongoUri);
    console.log('[Seed] Connected to MongoDB.');

    const adminEmail = (
      process.env.ADMIN_EMAIL || 'admin@quizforge.com'
    ).toLowerCase();

    const adminName =
      process.env.ADMIN_NAME || 'System Administrator';

    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPassword) {
      throw new Error('ADMIN_PASSWORD is missing in .env');
    }

    let admin = await User.findOne({
      email: adminEmail
    }).select('+password');

    if (admin) {
      admin.name = adminName;
      admin.password = adminPassword;
      admin.role = 'admin';
      admin.isActive = true;

      await admin.save();

      console.log(
        `[Seed] Admin password reset successfully: ${adminEmail}`
      );
    } else {
      admin = await User.create({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        isActive: true,
        isFirstLogin: false
      });

      console.log('========================================');
      console.log('Admin Account Created Successfully!');
      console.log(`Name: ${admin.name}`);
      console.log(`Email: ${admin.email}`);
      console.log(`Role: ${admin.role}`);
      console.log('========================================');
    }

  } catch (error) {
    console.error('[Seed Error]', error.message);
    process.exitCode = 1;

  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

seedAdmin();
