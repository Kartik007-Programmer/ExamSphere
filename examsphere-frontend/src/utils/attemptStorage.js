// The backend has no "my attempts" endpoint and never returns saved answers, so the browser keeps its own
// record of each attempt. This lets a student refresh mid-exam, see their results list, and resume after
// a re-login. One bucket per user, one record per exam.

const bucketKey = (userId) => `examsphere_attempts_${userId}`

function readAll(userId) {
  try {
    return JSON.parse(localStorage.getItem(bucketKey(userId)) || '{}')
  } catch {
    return {}
  }
}

function writeAll(userId, data) {
  try {
    localStorage.setItem(bucketKey(userId), JSON.stringify(data))
  } catch {
    /* storage full or blocked: the exam still works, it just cannot be resumed after a refresh */
  }
}

/**
 * Builds the local record from the start response.
 *
 * IMPORTANT: startedAt/expiresAt come from the server's shifted clock (+330 min), so they must never be
 * compared with the browser clock. We only use their DIFFERENCE (the real time allowed) and count it
 * down from the moment the response arrived.
 */
export function createRecord(res) {
  const durationMs = Math.max(0, new Date(res.expiresAt) - new Date(res.startedAt))
  const now = Date.now()
  return {
    attemptId: res.attemptId,
    examId: res.examId,
    examTitle: res.examTitle,
    questions: [...res.questions].sort((a, b) => a.position - b.position),
    durationMs,
    clientStartedAt: now,
    deadlineMs: now + durationMs, // browser-clock deadline used by the timer
    answers: {}, // { [questionId]: 'A' | 'B' | 'C' | 'D' }
    dirty: [], // questionIds whose latest answer has not been confirmed saved by the server
    status: 'IN_PROGRESS',
    result: null, // { obtainedMarks, totalMarks, percentage }
  }
}

export const attemptStorage = {
  getAll: (userId) => Object.values(readAll(userId)),

  getByExam: (userId, examId) => readAll(userId)[examId] ?? null,

  getByAttempt: (userId, attemptId) =>
    Object.values(readAll(userId)).find((r) => String(r.attemptId) === String(attemptId)) ?? null,

  save: (userId, record) => {
    const all = readAll(userId)
    all[record.examId] = record
    writeAll(userId, all)
  },

  patch: (userId, examId, changes) => {
    const all = readAll(userId)
    if (!all[examId]) return
    all[examId] = { ...all[examId], ...changes }
    writeAll(userId, all)
  },
}
