const express = require('express');
const router = express.Router();
const { authenticateUser, requireAdmin } = require('../middleware/authMiddleware');
const {
  getAllResults,
  getResultById,
  getMyResults,
} = require('../controllers/resultController');

// Student route to get personal results
router.get('/my-results', authenticateUser, getMyResults);

// Get single result (Admin or owner student)
router.get('/:id', authenticateUser, getResultById);

// Admin-only route to list all results
router.get('/', authenticateUser, requireAdmin, getAllResults);

module.exports = router;
