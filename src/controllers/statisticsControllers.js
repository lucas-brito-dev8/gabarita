const pool = require('../config/db')
const { insertStatistics } = require('../services/calculateStatisticsService')

const VALID_MOCK_EXAM_STATUS = 'Finalizado.'

async function calculateStatistics(req, res) {
    try {
        const mockExamId = Number(req.params.id)

        if (!Number.isInteger(mockExamId) || mockExamId <= 0) {
            return res.status(400).send('Id de simulado inválido.')
        }

        const fetchMockExam = await pool.query('SELECT id, user_id, status FROM mock_exam WHERE id = $1',
            [mockExamId]
        )

        if (fetchMockExam.rows.length === 0) {
            return res.status(404).send('Simulado inexistente.')
        }

        if (fetchMockExam.rows[0].user_id !== req.user.id) {
            return res.status(403).send('Acesso negado.')
        }

        if (fetchMockExam.rows[0].status !== VALID_MOCK_EXAM_STATUS) {
            return res.status(403).send('Acesso negado. Finalize o simulado primeiro.')
        }

        const existing = await pool.query(
            'SELECT id FROM statistics WHERE mock_exam_id = $1',
            [mockExamId]
        )

        if (existing.rows.length > 0) {
            return res.status(409).send('Estatísticas já calculadas. Consulte o resultado.')
        }

        const mockExamData = await pool.query(
            `SELECT a.answered_alternative, qb.correct_alternative
            FROM answers a
            JOIN mock_exam_questions meq ON meq.id = a.mock_exam_question_id
            JOIN question_bank qb ON qb.id = meq.question_id
            WHERE meq.mock_exam_id = $1`,
            [mockExamId]
        )

        const total = mockExamData.rows.length
        let correct = 0

        for (let data of mockExamData.rows) {
            if (data.answered_alternative === data.correct_alternative) {
                correct++
            }
        }

        if (total === 0) {
            return res.status(400).send('Simulado não possui questões suficientes.')
        }

        const statistics = await insertStatistics(total, correct, mockExamId)

        res.status(200).json(statistics)
    } catch (e) {
        console.log(e)
        return res.status(500).send('Erro interno do servidor.')
    }
}

async function getStatistics(req, res) {
    try {
        const mockExamId = Number(req.params.id)

        if (!Number.isInteger(mockExamId) || mockExamId <= 0) {
            return res.status(400).send('Id de simulado inválido.')
        }

        const fetchMockExam = await pool.query(
            'SELECT id, user_id, status FROM mock_exam WHERE id = $1',
            [mockExamId]
        )

        if (fetchMockExam.rows.length === 0) {
            return res.status(404).send('Simulado inexistente.')
        }

        if (fetchMockExam.rows[0].user_id !== req.user.id) {
            return res.status(403).send('Acesso negado.')
        }

        if (fetchMockExam.rows[0].status !== VALID_MOCK_EXAM_STATUS) {
            return res.status(403).send('Acesso negado. Finalize o simulado primeiro.')
        }

        const fetchStatistics = await pool.query(
            'SELECT total_questions, correct, percentage FROM statistics WHERE mock_exam_id = $1',
            [mockExamId]
        )

        if (fetchStatistics.rows.length === 0) {
            return res.status(404).send('Estatísticas ainda não calculadas.')
        }

        const stats = fetchStatistics.rows[0]

        return res.status(200).json({
            total: stats.total_questions,
            correct: stats.correct,
            percentage: Math.round(Number(stats.percentage) * 100)
        })
    } catch (e) {
        console.log(e)
        return res.status(500).send('Erro interno do servidor.')
    }
}

module.exports = { calculateStatistics, getStatistics }