const express = require('express');
const router = express.Router();
const TournamentController = require('../controllers/tournamentController');

// POST /api/tournaments — Create tournament
router.post('/', TournamentController.create);

// GET /api/tournaments/:code — Get by code (for landing page code lookup)
router.get('/:code', TournamentController.getByCode);

// GET /api/tournaments/:code/overview — Full data
router.get('/:code/overview', TournamentController.getOverview);

module.exports = router;
