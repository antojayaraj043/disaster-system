const express = require('express');
const router = express.Router();
const {
  getTeams,
  getTeamById,
  createTeam,
  updateTeam,
  deleteTeam,
  assignTeam,
  getAssignments,
  updateAssignment,
} = require('../controllers/rescueController');
const { protect, authorize } = require('../middleware/auth');
const { validateTeam } = require('../middleware/validation');

router.get('/teams', protect, getTeams);
router.post('/teams', protect, authorize('admin', 'mediator'), validateTeam, createTeam);
router.get('/teams/:id', protect, getTeamById);
router.put('/teams/:id', protect, authorize('admin', 'mediator'), validateTeam, updateTeam);
router.delete('/teams/:id', protect, authorize('admin', 'mediator'), deleteTeam);
router.post('/assign', protect, authorize('admin', 'mediator'), assignTeam);
router.get('/assignments', protect, getAssignments);
router.put('/assignments/:id', protect, updateAssignment);

module.exports = router;
