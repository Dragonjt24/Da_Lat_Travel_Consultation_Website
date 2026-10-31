import { Routes, Route, Navigate } from "react-router-dom";
import HomePage from "./pages/HomePage";
import AuthPage from "./pages/AuthPage";
import TouristsPage from "./pages/TouristsPage";
import ProvidersPage from "./pages/ProvidersPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/auth/:mode" element={<AuthPage />} />
      <Route path="/tourists" element={<TouristsPage />} />
      <Route path="/providers" element={<ProvidersPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}