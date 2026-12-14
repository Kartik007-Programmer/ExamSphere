import { examApi } from './examApi'
import { questionApi } from './questionApi'

// An exam only stores question IDs, so fetch the exam and then each question.
// Questions that cannot be loaded come back as { id, missing: true }.
export async function loadExamWithQuestions(examId) {
  const exam = await examApi.getById(examId)
  const results = await Promise.allSettled(exam.questionIds.map((id) => questionApi.getById(id)))
  const questions = results.map((r, i) =>
    r.status === 'fulfilled' ? r.value : { id: exam.questionIds[i], missing: true }
  )
  return { exam, questions }
}
