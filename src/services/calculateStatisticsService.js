const pool = require('../config/db')

async function insertStatistics(total, correct, mockExamId) {
    const percentage = Number((correct / total).toFixed(2))

    await pool.query('INSERT INTO statistics (mock_exam_id, total_questions, correct, percentage) VALUES ($1, $2, $3, $4)',
        [mockExamId, total, correct, percentage]
    )

    return { total: total, correct: correct, percentage: percentage * 100 }
}

module.exports = { insertStatistics }