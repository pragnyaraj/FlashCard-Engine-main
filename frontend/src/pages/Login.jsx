import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Zap, Eye, EyeOff } from "lucide-react";
import useAuth from "../store/useAuth";

export default function Login() {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { login, signup, loading, error, clearError } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    let success;
    if (isSignup) {
      success = await signup(email, password, displayName);
    } else {
      success = await login(email, password);
    }
    if (success) navigate("/");
  };

  const toggleMode = () => {
    setIsSignup(!isSignup);
    clearError();
  };

  return (
    <div className="min-h-screen flex">
      {/* Left — Branding */}
      <div className="hidden lg:flex flex-1 bg-surface-900 flex-col justify-center px-16 relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, rgb(232,155,34) 1px, transparent 0)`,
          backgroundSize: '32px 32px',
        }} />

        <div className="relative">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-12 h-12 rounded-2xl bg-accent-500 flex items-center justify-center shadow-lg shadow-accent-500/20">
              <Zap size={24} className="text-white" />
            </div>
            <span className="font-display font-bold text-2xl text-stone-100">FlashEngine</span>
          </div>

          <h1 className="font-display text-4xl font-bold text-stone-100 leading-tight mb-4">
            Turn anything into<br />
            <span className="text-accent-400">smart flashcards</span>
          </h1>
          <p className="text-stone-400 text-lg leading-relaxed max-w-md">
            Upload PDFs, generate AI-powered flashcards, and master any subject with
            adaptive spaced repetition.
          </p>

          <div className="flex gap-6 mt-10">
            {[
              { num: "FSRS", sub: "Algorithm" },
              { num: "AI", sub: "Generated" },
              { num: "∞", sub: "Free cards" },
            ].map((s) => (
              <div key={s.sub} className="text-center">
                <div className="text-xl font-display font-bold text-accent-400">{s.num}</div>
                <div className="text-xs text-stone-500 mt-1">{s.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right — Form */}
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2.5 mb-8 justify-center">
            <div className="w-9 h-9 rounded-xl bg-accent-500 flex items-center justify-center">
              <Zap size={18} className="text-white" />
            </div>
            <span className="font-display font-bold text-xl">FlashEngine</span>
          </div>

          <h2 className="font-display text-2xl font-bold text-stone-100 mb-1">
            {isSignup ? "Create account" : "Welcome back"}
          </h2>
          <p className="text-sm text-stone-500 mb-8">
            {isSignup ? "Start your learning journey" : "Sign in to continue studying"}
          </p>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 ring-1 ring-red-500/20 text-sm text-red-400">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <div>
                <label className="block text-xs font-medium text-stone-400 mb-1.5">Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  className="input"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-stone-400 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-400 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input pr-10"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-300"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-3 text-sm disabled:opacity-50"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : isSignup ? "Create account" : "Sign in"}
            </button>
          </form>

          <p className="text-center text-sm text-stone-500 mt-6">
            {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
            <button onClick={toggleMode} className="text-accent-400 hover:text-accent-300 font-medium">
              {isSignup ? "Sign in" : "Sign up"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
