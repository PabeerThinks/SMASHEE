const express = require('express');
const router = express.Router({ mergeParams: true });
const MatchController = require('../controllers/matchController');

// GET /api/tournaments/:code/fixtures
router.get('/fixtures', MatchController.getFixtures);

// GET /api/tournaments/:code/standings
router.get('/standings', MatchController.getStandings);

// PUT /api/tournaments/:code/matches/:matchId
router.put('/matches/:matchId', MatchController.updateResult);

module.exports = router;
