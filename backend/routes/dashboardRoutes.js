const express = require('express');
const router = express.Router();
const { authenticateUser, requireAdmin } = require('../middleware/authMiddleware');
const { getAdminStats } = require('../controllers/dashboardController');

router.get('/stats', authenticateUser, requireAdmin, getAdminStats);

module.exports = router;
