import api from './axios'

// ExamResponse: { id, title, description, durationMinutes, totalMarks, startTime, endTime,
//                 createdById, status: 'DRAFT'|'PUBLISHED'|'CANCELLED', questionIds, createdAt }
// Create/Update body: { title, description, durationMinutes (1-600), totalMarks (>=1),
//                       startTime, endTime (ISO instants), questionIds (1-200, no duplicates) }
export const examApi = {
  create: (body) => api.post('/api/exams', body).then((r) => r.data),
  getMy: () => api.get('/api/exams/my').then((r) => r.data),
  getPublished: () => api.get('/api/exams/published').then((r) => r.data),
  getById: (id) => api.get(`/api/exams/${id}`).then((r) => r.data), // teacher/admin only
  update: (id, body) => api.put(`/api/exams/${id}`, body).then((r) => r.data), // DRAFT only
  publish: (id) => api.patch(`/api/exams/${id}/publish`).then((r) => r.data), // DRAFT only
  cancel: (id) => api.patch(`/api/exams/${id}/cancel`).then(() => undefined), // 204, no body
  getAttemptInfo: (id) => api.get(`/api/exams/${id}/attempt-info`).then((r) => r.data),
}
