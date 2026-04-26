import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";

// Common pages
import HomePage from "./pages/common/HomePage.jsx";
import ResultsPage from "./pages/common/ResultsPage.jsx";
import SetupAdminPage from "./pages/common/SetupAdminPage.jsx";

// Admin pages
import AdminLoginPage from "./pages/admin/AdminLoginPage.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import StateManagement from "./pages/admin/StateManagement.jsx";
import ConstituencyManagement from "./pages/admin/ConstituencyManagement.jsx";
import VoterManagement from "./pages/admin/VoterManagement.jsx";
import ElectionManagement from "./pages/admin/ElectionManagement.jsx";
import PartyManagement from "./pages/admin/PartyManagement.jsx";
import CandidateManagement from "./pages/admin/CandidateManagement.jsx";
import ElectionControl from "./pages/admin/ElectionControl.jsx";
import AdminResults from "./pages/admin/AdminResults.jsx";

// Voter pages
import VoterLoginPage from "./pages/voter/VoterLoginPage.jsx";
import VoterDashboard from "./pages/voter/VoterDashboard.jsx";
import VotingPage from "./pages/voter/VotingPage.jsx";
import VoteConfirmation from "./pages/voter/VoteConfirmation.jsx";

const ProtectedAdmin = ({ children }) => {
  const { user, role, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><span className="spinner" /></div>;
  if (!user || role !== "admin") return <Navigate to="/admin/login" replace />;
  return children;
};

const ProtectedVoter = ({ children }) => {
  const { user, role, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><span className="spinner" /></div>;
  if (!user || role !== "voter") return <Navigate to="/voter/login" replace />;
  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/" element={<HomePage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/setup-admin" element={<SetupAdminPage />} />

          {/* Admin auth */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Admin protected */}
          <Route path="/admin/dashboard" element={<ProtectedAdmin><AdminDashboard /></ProtectedAdmin>} />
          <Route path="/admin/states" element={<ProtectedAdmin><StateManagement /></ProtectedAdmin>} />
          <Route path="/admin/constituencies" element={<ProtectedAdmin><ConstituencyManagement /></ProtectedAdmin>} />
          <Route path="/admin/voters" element={<ProtectedAdmin><VoterManagement /></ProtectedAdmin>} />
          <Route path="/admin/elections" element={<ProtectedAdmin><ElectionManagement /></ProtectedAdmin>} />
          <Route path="/admin/parties" element={<ProtectedAdmin><PartyManagement /></ProtectedAdmin>} />
          <Route path="/admin/candidates" element={<ProtectedAdmin><CandidateManagement /></ProtectedAdmin>} />
          <Route path="/admin/election-control" element={<ProtectedAdmin><ElectionControl /></ProtectedAdmin>} />
          <Route path="/admin/results" element={<ProtectedAdmin><AdminResults /></ProtectedAdmin>} />

          {/* Voter auth */}
          <Route path="/voter/login" element={<VoterLoginPage />} />

          {/* Voter protected */}
          <Route path="/voter/dashboard" element={<ProtectedVoter><VoterDashboard /></ProtectedVoter>} />
          <Route path="/voter/vote" element={<ProtectedVoter><VotingPage /></ProtectedVoter>} />
          <Route path="/voter/confirmation" element={<ProtectedVoter><VoteConfirmation /></ProtectedVoter>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
