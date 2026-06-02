import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { api, localRegister, localLogin, saveLocalUser } from "../utils/api";

interface AuthResponse {
  user: { id: string; email: string; shareSlug: string };
  accessToken: string;
  refreshToken: string;
}

export function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";
      const result = await api.post<AuthResponse>(endpoint, { email, password });
      setAuth(result.user, result.accessToken, result.refreshToken);
      navigate("/predictor");
    } catch {
      // Backend unavailable — use local auth
      try {
        const result = isRegister
          ? localRegister(email, password)
          : localLogin(email, password);
        saveLocalUser(email, result.user.id, result.user.shareSlug);
        setAuth(result.user, result.accessToken, result.refreshToken);
        navigate("/predictor");
      } catch (localErr: any) {
        setError(localErr.message || "Something went wrong");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <h1 className="font-heading text-2xl font-bold text-center mb-1">
            {isRegister ? "Create Account" : "Welcome Back"}
          </h1>
          <p className="text-slate text-center text-sm mb-6">
            {isRegister
              ? "Sign up to save and share your predictions"
              : "Sign in to access your predictions"}
          </p>

          {error && (
            <div className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-2.5 mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                placeholder="Min 6 characters"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-gold text-navy font-bold rounded-lg hover:bg-gold-dark transition-colors disabled:opacity-50"
            >
              {loading ? "Loading..." : isRegister ? "Create Account" : "Sign In"}
            </button>
          </form>

          <div className="text-center mt-4">
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
              }}
              className="text-sm text-slate hover:text-navy"
            >
              {isRegister
                ? "Already have an account? Sign in"
                : "Don't have an account? Sign up"}
            </button>
          </div>
        </div>

        <p className="text-center text-sm text-slate mt-4">
          <Link to="/" className="hover:text-navy">
            &larr; Back to Home
          </Link>
        </p>
      </div>
    </div>
  );
}
