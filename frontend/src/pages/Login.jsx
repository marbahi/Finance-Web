import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!username || !password) {
      setError('Isi username dan password')
      return
    }
    setLoading(true)
    try {
      await login(username, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F3EF] font-sans px-4">
      <div className="w-full max-w-sm">
        <div className="fm-card p-8">
          <BrandLogo size={48} className="mx-auto mb-4 drop-shadow-sm" />
          <h1 className="text-xl font-bold text-[#141513] text-center mb-1 tracking-tight">
            Finance Monitor
          </h1>
          <p className="text-xs text-[#6B6961] text-center mb-6">
            Masuk untuk mengelola keuangan Anda
          </p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F3EF] border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20 focus:bg-white transition-colors"
                autoFocus
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#6B6961] mb-1.5 block">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F3EF] border border-[#E6E4DD] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#141513]/20 focus:bg-white transition-colors"
              />
            </div>
            {error && (
              <p className="text-xs font-medium text-[#F14E23] bg-[#F14E23]/10 px-3 py-2 rounded-xl">{error}</p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 text-sm font-semibold rounded-full fm-cta-vermilion disabled:opacity-50 transition-all"
            >
              {loading ? 'Memuat...' : 'Masuk'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
