import { Link, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/predictor", label: "Predictor" },
  { to: "/groups", label: "Groups" },
  { to: "/builder", label: "Build Bracket" },
  { to: "/ai-predictions", label: "AI Picks" },
  { to: "/bracket", label: "Bracket" },
];

export function Navbar() {
  const location = useLocation();
  const { user, logout } = useAuthStore();

  return (
    <nav className="bg-navy text-white sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-gold text-2xl font-bold font-heading">⚽</span>
            <span className="font-heading font-bold text-lg tracking-tight">
              WC 2026 <span className="text-gold">Predictor</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  location.pathname === link.to
                    ? "bg-navy-light text-gold"
                    : "text-gray-300 hover:text-white hover:bg-navy-light"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <span className="text-sm text-gray-300 hidden sm:block">
                  {user.email}
                </span>
                <button
                  onClick={logout}
                  className="text-sm px-3 py-1.5 rounded bg-navy-light hover:bg-gold hover:text-navy transition-colors"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="text-sm px-4 py-1.5 rounded bg-gold text-navy font-semibold hover:bg-gold-dark transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
