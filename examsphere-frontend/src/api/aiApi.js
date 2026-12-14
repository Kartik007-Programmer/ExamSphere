import api from './axios'

// Request: { topic, count (>=1), difficulty: 'EASY'|'MEDIUM'|'HARD' }
// Response: { questions: [{ questionText, optionA..optionD, correctOption, topic, difficulty }] }
// Nothing is saved by this call: save the chosen questions with questionApi.createMultiple().
export const aiApi = {
  generateQuestions: (body) =>
    api.post('/api/ai/generate-questions', body, { timeout: 120000 }).then((r) => r.data),
}
