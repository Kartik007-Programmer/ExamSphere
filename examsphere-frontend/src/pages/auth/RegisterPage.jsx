import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Mail, Lock, UserPlus, AlertCircle } from 'lucide-react'
import AuthLayout from '../../components/layout/AuthLayout'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import useAuth from '../../hooks/useAuth'
import { getErrorMessage } from '../../api/axios'
import { compact, rules } from '../../utils/validators'
import { getHomeRoute, ROUTES } from '../../utils/constants'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const validateField = (name, value = form[name], state = form) => {
    switch (name) {
      case 'fullName': return rules.fullName(value)
      case 'email': return rules.email(value)
      case 'password': return rules.newPassword(value)
      case 'confirmPassword': return rules.confirmPassword(value, state.password)
      default: return ''
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    const next = { ...form, [name]: value }
    setForm(next)
    setServerError('')
    setErrors((er) => {
      const updated = { ...er, [name]: er[name] ? validateField(name, value, next) : '' }
      // Keep "passwords match" in sync while the user edits the password field.
      if (name === 'password' && er.confirmPassword) {
        updated.confirmPassword = rules.confirmPassword(next.confirmPassword, value)
      }
      return updated
    })
  }

  const handleBlur = (e) => {
    const { name, value } = e.target
    setErrors((er) => ({ ...er, [name]: validateField(name, value) }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const found = compact({
      fullName: validateField('fullName'),
      email: validateField('email'),
      password: validateField('password'),
      confirmPassword: validateField('confirmPassword'),
    })
    setErrors(found)
    if (Object.keys(found).length) return

    setSubmitting(true)
    setServerError('')
    try {
      // The backend returns a token on register, so the user is signed in straight away.
      const user = await register(form.fullName.trim(), form.email.trim(), form.password)
      navigate(getHomeRoute(user.role), { replace: true })
    } catch (err) {
      setServerError(
        err.response?.status === 409
          ? 'An account with this email already exists.'
          : getErrorMessage(err, 'Unable to create your account. Please try again.')
      )
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join ExamSphere as a student. It only takes a minute."
      footer={
        <>
          Already have an account?{' '}
          <Link to={ROUTES.LOGIN} className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="whitespace-pre-line">{serverError}</span>
          </div>
        )}

        <Input
          label="Full name"
          name="fullName"
          icon={User}
          placeholder="Jane Doe"
          autoComplete="name"
          value={form.fullName}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.fullName}
        />

        <Input
          label="Email"
          name="email"
          type="email"
          icon={Mail}
          placeholder="you@example.com"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.email}
        />

        <Input
          label="Password"
          name="password"
          type="password"
          icon={Lock}
          placeholder="At least 12 characters"
          autoComplete="new-password"
          hint="Use 12 to 72 characters."
          value={form.password}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.password}
        />

        <Input
          label="Confirm password"
          name="confirmPassword"
          type="password"
          icon={Lock}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.confirmPassword}
        />

        <Button type="submit" size="lg" icon={UserPlus} loading={submitting} className="w-full">
          {submitting ? 'Creating account...' : 'Create account'}
        </Button>
      </form>
    </AuthLayout>
  )
}
