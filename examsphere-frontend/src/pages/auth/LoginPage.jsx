import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Mail, Lock, LogIn, AlertCircle } from 'lucide-react'
import AuthLayout from '../../components/layout/AuthLayout'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import useAuth from '../../hooks/useAuth'
import { getErrorMessage } from '../../api/axios'
import { compact, rules } from '../../utils/validators'
import { getHomeRoute, ROUTES } from '../../utils/constants'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const validateField = (name, value = form[name]) =>
    name === 'email' ? rules.email(value) : rules.loginPassword(value)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }))
    if (serverError) setServerError('')
  }

  const handleBlur = (e) => {
    const { name, value } = e.target
    setErrors((er) => ({ ...er, [name]: validateField(name, value) }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const found = compact({
      email: validateField('email'),
      password: validateField('password'),
    })
    setErrors(found)
    if (Object.keys(found).length) return

    setSubmitting(true)
    setServerError('')
    try {
      const user = await login(form.email.trim(), form.password)
      // Return to the page the user originally wanted; ProtectedRoute bounces them if the role doesn't fit.
      const from = location.state?.from?.pathname
      navigate(from && from !== ROUTES.LOGIN ? from : getHomeRoute(user.role), { replace: true })
    } catch (err) {  
      setServerError(
        err.response?.status === 401
          ? 'Invalid email or password.'
          : getErrorMessage(err, 'Unable to sign in. Please try again.')
      )
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue to your dashboard."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link to={ROUTES.REGISTER} className="font-semibold text-primary hover:underline">
            Create one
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
          placeholder="Enter your password"
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.password}
        />

        <Button type="submit" size="lg" icon={LogIn} loading={submitting} className="w-full">
          {submitting ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>
    </AuthLayout>
  )
}
