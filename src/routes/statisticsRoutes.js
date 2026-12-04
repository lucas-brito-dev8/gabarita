const express = require('express')
const router = express.Router()
const { verifyToken } = require('../middlewares/auth')
const { calculateStatistics, getStatistics } = require('../controllers/statisticsControllers')

router.get('/calculateStatistics/:id', verifyToken, calculateStatistics)
router.get('/getStatistics/:id', verifyToken, getStatistics)

module.exports = router