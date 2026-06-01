import { Routes, Route, Navigate } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import Landing from "./screens/Landing";
import Onboarding from "./screens/Onboarding";
import Home from "./screens/Home";
import Insights from "./screens/Insights";
import Plan from "./screens/Plan";
import Profile from "./screens/Profile";
import Review from "./screens/Review";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/start" element={<Onboarding />} />
      <Route element={<AppLayout />}>
        <Route path="/home" element={<Home />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/plan" element={<Plan />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/review" element={<Review />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
