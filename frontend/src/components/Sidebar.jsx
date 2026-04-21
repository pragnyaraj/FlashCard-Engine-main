import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Library,
  BarChart3,
  MessageCircle,
  LogOut,
  Zap,
  Plus,
} from "lucide-react";
import useAuth from "../store/useAuth";

const NAV_ITEMS = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/decks", icon: Library, label: "Decks" },
  { to: "/analytics", icon: BarChart3, label: "Analytics" },
  { to: "/chat", icon: MessageCircle, label: "AI Assistant" },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[220px] bg-surface-950 border-r border-stone-800/50 flex flex-col z-50">
      {/* Logo */}
      <div className="px-5 py-5 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-accent-500 flex items-center justify-center">
          <Zap size={16} className="text-white" />
        </div>
        <span className="font-display font-bold text-base text-stone-100 tracking-tight">
          FlashEngine
        </span>
      </div>

      {/* Quick action */}
      <div className="px-3 mb-2">
        <button
          onClick={() => navigate("/decks?upload=true")}
          className="btn-primary w-full justify-center text-xs py-2"
        >
          <Plus size={14} />
          Upload PDF
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-2 space-y-0.5">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                isActive
                  ? "bg-surface-800 text-stone-100 ring-1 ring-stone-700/50"
                  : "text-stone-500 hover:text-stone-300 hover:bg-surface-900"
              }`
            }
          >
            <Icon size={17} strokeWidth={1.8} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="px-3 pb-4 border-t border-stone-800/50 pt-3 mt-auto">
        <div className="flex items-center gap-3 px-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-accent-500/20 flex items-center justify-center text-accent-400 text-xs font-bold">
            {user?.display_name?.[0]?.toUpperCase() || "U"}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-stone-200 truncate">{user?.display_name}</p>
            <p className="text-[11px] text-stone-500 truncate">{user?.email}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="btn-ghost w-full justify-start text-xs text-stone-500">
          <LogOut size={14} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
