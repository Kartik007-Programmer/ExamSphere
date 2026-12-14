export const ROLES = {
  STUDENT: "STUDENT",
  TEACHER: "TEACHER",
  ADMIN: "ADMIN",
}

export const STAFF_ROLES = [ROLES.TEACHER, ROLES.ADMIN]
export const ALL_ROLES = [ROLES.STUDENT, ROLES.TEACHER, ROLES.ADMIN]

export const STORAGE_KEYS = {
  TOKEN: "examsphere_token",
  USER: "examsphere_user",
}

// Window event fired by the Axios interceptor on 401, so AuthContext can reset state.
export const UNAUTHORIZED_EVENT = "examsphere:unauthorized"

export const ROUTES = {
  LOGIN: "/login",
  REGISTER: "/register",
  STUDENT_HOME: "/student/exams",
  TEACHER_HOME: "/teacher/exams",
}

export const getHomeRoute = (role) =>
  role === ROLES.STUDENT ? ROUTES.STUDENT_HOME : ROUTES.TEACHER_HOME

// Your exam and attempt services compare exam windows against a clock shifted by +330 minutes
// (app.zone-offset-minutes). The exam form compensates so "10:00 my time" opens at 10:00 real time.
// If you remove the shift on the backend, set this to 0.
export const SERVER_CLOCK_OFFSET_MINUTES = 330