const express = require('express');
const router = express.Router();
const { createProject, getProjects, addMemberToProject } = require('../controllers/projectController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, getProjects)
  .post(protect, admin, createProject);

router.post('/:id/members', protect, admin, addMemberToProject);

module.exports = router;
