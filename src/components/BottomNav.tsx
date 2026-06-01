import { NavLink } from "react-router-dom";
import { Home as HomeIcon, BarChart3, Target, User } from "lucide-react";

const items = [
  { to: "/home", label: "Home", icon: HomeIcon },
  { to: "/insights", label: "Insights", icon: BarChart3 },
  { to: "/plan", label: "Plan", icon: Target },
  { to: "/profile", label: "Profile", icon: User },
];

export default function BottomNav() {
  return (
    <nav className="lg:hidden fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md" style={{ zIndex: 20 }}>
      <div className="card mx-4 mb-4 flex justify-around items-center h-16">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className="flex flex-col items-center gap-1 text-xs"
            style={({ isActive }) => ({
              color: isActive ? "#1F6B43" : "#6B6258",
              fontWeight: isActive ? 600 : 400,
            })}
          >
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
