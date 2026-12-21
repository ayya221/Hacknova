import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, PackageSearch } from 'lucide-react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export default function Auth() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email'))
    const password = String(data.get('password'))
    try {
      if (supabase) {
        const result = mode === 'login'
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({ email, password })
        if (result.error) throw result.error
      } else if (password.length < 6) {
        throw new Error('Use at least 6 characters for demo registration.')
      }
      navigate('/')
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Unable to continue.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <aside className="auth-brand">
        <div className="brand auth-logo"><div className="brand-mark"><PackageSearch size={24}/></div><div><strong>SmartRetail</strong><span>Business Suite</span></div></div>
        <div className="auth-message"><p className="eyebrow">Smarter decisions. Less waste.</p><h2>Run your shop with clarity.</h2><p>Forecast demand, protect margins, and bring customers back with one simple workspace.</p></div>
      </aside>
      <main className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit}>
          <div className="auth-tabs"><button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Sign in</button><button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Create account</button></div>
          {mode === 'register' && <label>Shop name<input name="shop" placeholder="Fresh Mart"/></label>}
          <label>Email address<input name="email" type="email" required placeholder="owner@shop.com"/></label>
          <label>Password<input name="password" type="password" required minLength={6} placeholder="Minimum 6 characters"/></label>
          {error && <div className="error-state">{error}</div>}
          <button className="primary-button auth-submit" disabled={loading}>{loading ? 'Please wait...' : mode === 'login' ? 'Sign in to dashboard' : 'Create shop account'}<ArrowRight size={17}/></button>
          {!isSupabaseConfigured && <p className="demo-note">Demo mode: Supabase is not configured. Any valid 6+ character password works.</p>}
        </form>
      </main>
    </div>
  )
}
