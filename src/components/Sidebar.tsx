import { NavLink } from "react-router-dom";
import { Home as HomeIcon, BarChart3, Target, User } from "lucide-react";
import { C } from "../theme";

const items = [
  { to: "/home", label: "Home", icon: HomeIcon },
  { to: "/insights", label: "Insights", icon: BarChart3 },
  { to: "/plan", label: "Plan", icon: Target },
  { to: "/profile", label: "Profile", icon: User },
];

export default function Sidebar() {
  return (
    <aside
      className="hidden lg:flex flex-col fixed inset-y-0 left-0 w-64 px-5 py-7"
      style={{ borderRight: `1px solid ${C.line}`, backgroundColor: C.surface }}
    >
      <div className="flex items-center gap-2 mb-8 px-2">
        <span className="font-display" style={{ fontSize: 22, fontWeight: 600, letterSpacing: "0.02em" }}>
          FinMate
        </span>
        <span style={{ width: 18, height: 2, backgroundColor: C.gold, borderRadius: 2 }} />
      </div>
      <nav className="flex flex-col gap-1">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition"
            style={({ isActive }) => ({
              backgroundColor: isActive ? C.emeraldWash : "transparent",
              color: isActive ? C.emerald : C.muted,
              fontWeight: isActive ? 600 : 500,
            })}
          >
            <Icon size={19} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto text-xs" style={{ color: C.muted }}>Beta · Made in India</div>
    </aside>
  );
}
