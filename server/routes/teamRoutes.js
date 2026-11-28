const express = require('express');
const router = express.Router({ mergeParams: true }); // mergeParams to access :code
const TeamController = require('../controllers/teamController');

// POST /api/tournaments/:code/teams
router.post('/', TeamController.addTeams);

// GET /api/tournaments/:code/teams
router.get('/', TeamController.getTeams);

module.exports = router;
