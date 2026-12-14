import api from './axios'

// CreateQuestionRequest: { questionText, optionA, optionB, optionC, optionD,
//                          correctOption: 'A'|'B'|'C'|'D', topic, difficulty: 'EASY'|'MEDIUM'|'HARD' }
// QuestionResponse adds: { id, createdById, createdAt }
export const questionApi = {
  create: (body) => api.post('/api/questions', body).then((r) => r.data),
  createMultiple: (list) => api.post('/api/questions/multi', list).then((r) => r.data),
  getById: (id) => api.get(`/api/questions/${id}`).then((r) => r.data),
  getForStudent: (id) => api.get(`/api/questions/student/${id}`).then((r) => r.data),
  // Spring Page: { content, totalPages, totalElements, number, size, ... }  (size 1-100)
  list: (page = 0, size = 10) =>
    api.get('/api/questions', { params: { page, size } }).then((r) => r.data),
  update: (id, body) => api.put(`/api/questions/${id}`, body).then((r) => r.data),
  remove: (id) => api.delete(`/api/questions/${id}`).then(() => undefined),
}
