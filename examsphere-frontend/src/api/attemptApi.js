import api from './axios'

// StartAttemptResponse: { attemptId, examId, examTitle, startedAt, expiresAt,
//                         questions: [{ questionId, questionText, optionA..optionD, position }] }
// SubmitAttemptResponse: { attemptId, status, totalMarks, obtainedMarks, percentage }
// ResultResponse: { attemptId, examId, status, totalMarks, obtainedMarks, percentage, startedAt, submittedAt }
// status: 'IN_PROGRESS' | 'SUBMITTED' | 'AUTO_SUBMITTED'
export const attemptApi = {
  start: (examId) => api.post(`/api/attempts/exams/${examId}/start`).then((r) => r.data), // 201

  // 204 -> saved. 200 (with a SubmitAttemptResponse body) -> time had expired and the server auto-submitted.
  saveAnswer: (attemptId, questionId, selectedOption) =>
    api
      .put(`/api/attempts/${attemptId}/questions/${questionId}/answer`, { selectedOption })
      .then((r) => ({ autoSubmitted: r.status === 200, data: r.data })),

  submit: (attemptId) => api.post(`/api/attempts/${attemptId}/submit`).then((r) => r.data),
  getResult: (attemptId) => api.get(`/api/attempts/${attemptId}/result`).then((r) => r.data), // 409 until submitted
}
