import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Code2, Flame, Trophy, Users } from 'lucide-react'

export default function AuthPage() {
  const [isSignUp, setIsSignUp] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setMessage({ type: '', text: '' })

    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName.trim() || email.split('@')[0] },
        },
      })

      if (error) {
        setMessage({ type: 'error', text: error.message })
      } else if (!data.session) {
        setMessage({
          type: 'success',
          text: 'Account created! Check your email to confirm your account, then sign in.',
        })
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        setMessage({ type: 'error', text: error.message })
      }
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full grid md:grid-cols-2 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        {/* Left Info Panel */}
        <div className="p-8 bg-gradient-to-br from-indigo-600 to-violet-700 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-white font-bold text-xl">
              <Code2 className="w-7 h-7" />
              <span>CodeTrack</span>
            </div>
            <h1 className="mt-6 text-3xl font-extrabold text-white leading-tight">
              Learn together. Track daily. Build real projects.
            </h1>
            <p className="mt-3 text-indigo-100 text-sm leading-relaxed">
              Log your daily coding tasks, keep your streak alive, upload assignments, and follow what fellow learners are building.
            </p>
          </div>

          <div className="mt-8 space-y-3 text-sm text-indigo-100">
            <div className="flex items-center gap-3">
              <Flame className="w-5 h-5 text-amber-300 shrink-0" />
              <span>Daily task logging with automatic streaks</span>
            </div>
            <div className="flex items-center gap-3">
              <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
              <span>Earn points & climb the student leaderboard</span>
            </div>
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-amber-300 shrink-0" />
              <span>Shared feed of projects & uploaded assignments</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 flex flex-col justify-center">
          <h2 className="text-2xl font-bold text-white">
            {isSignUp ? 'Create Student Account' : 'Welcome Back'}
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            {isSignUp
              ? 'Set up your profile to start tracking your programming journey.'
              : 'Sign in to log today’s progress and check the feed.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {isSignUp && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Zeeshan"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {message.text && (
              <div
                className={`p-3 rounded-lg text-sm ${
                  message.type === 'error'
                    ? 'bg-red-500/10 border border-red-500/30 text-red-300'
                    : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                }`}
              >
                {message.text}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 font-semibold text-white transition cursor-pointer"
            >
              {loading
                ? 'Please wait...'
                : isSignUp
                ? 'Create Account'
                : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-400">
            {isSignUp ? 'Already have an account?' : "Don't have an account yet?"}{' '}
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp)
                setMessage({ type: '', text: '' })
              }}
              className="text-indigo-400 hover:text-indigo-300 font-medium cursor-pointer"
            >
              {isSignUp ? 'Sign In' : 'Sign Up'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}