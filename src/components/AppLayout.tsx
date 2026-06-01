import { Outlet, Navigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import BottomNav from "./BottomNav";
import ManualEntry from "./ManualEntry";
import { useAuth } from "../lib/AuthContext";
import { isSupabaseConfigured } from "../lib/supabase";

export default function AppLayout() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#FBFAF6" }}>
        <div
          className="animate-spin rounded-full"
          style={{ width: 40, height: 40, border: "3px solid #E7E1D6", borderTopColor: "#1F6B43" }}
        />
      </div>
    );
  }

  // When Supabase is configured, require a logged-in session for the app.
  if (isSupabaseConfigured && !session) {
    return <Navigate to="/start" replace />;
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#FBFAF6" }}>
      <Sidebar />

      {/* Mobile masthead */}
      <header className="lg:hidden pt-6 pb-1 flex flex-col items-center gap-1.5">
        <span className="font-display" style={{ fontSize: 19, fontWeight: 600, letterSpacing: "0.06em", color: "#1A1714" }}>
          FinMate
        </span>
        <span style={{ width: 26, height: 1.5, backgroundColor: "#B0832F", borderRadius: 2 }} />
      </header>

      <main className="lg:pl-64">
        <div className="mx-auto max-w-5xl px-5 lg:px-10 pt-3 lg:pt-10 pb-28 lg:pb-12">
          <Outlet />
        </div>
      </main>

      <BottomNav />
      <ManualEntry />
    </div>
  );
}
