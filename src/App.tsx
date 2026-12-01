import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import NewPatient from "./pages/NewPatient";
import Prescription from "./pages/Prescription";
import PatientHistory from "./pages/PatientHistory";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import AdminPanel from "./pages/AdminPanel";
import ScientificLibrary from "./pages/ScientificLibrary";
import LaudoReview from "./pages/LaudoReview";

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/cadastro" element={<Register />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/admin" element={<AdminPanel />} />
              <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/perfil" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="/pacientes/novo" element={<ProtectedRoute><NewPatient /></ProtectedRoute>} />
              <Route path="/pacientes/:patientId/editar" element={<ProtectedRoute><NewPatient /></ProtectedRoute>} />
              <Route path="/prescricao/:patientId" element={<ProtectedRoute><Prescription /></ProtectedRoute>} />
              <Route path="/pacientes/:patientId/historico" element={<ProtectedRoute><PatientHistory /></ProtectedRoute>} />
              <Route path="/biblioteca" element={<ProtectedRoute><ScientificLibrary /></ProtectedRoute>} />
              <Route path="/revisao-laudos" element={<ProtectedRoute><LaudoReview /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
