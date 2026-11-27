import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { FinancialProvider } from "@/hooks/useFinancial";
import { StudentProvider } from "@/hooks/useStudents";
import { AppLayout } from "@/components/AppLayout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Dashboard from "@/pages/Dashboard";
import CashFlow from "@/pages/CashFlow";
import Canteen from "@/pages/Canteen";
import SalaryAnalysis from "@/pages/SalaryAnalysis";
import Reserves from "@/pages/Reserves";
import Students from "@/pages/Students";
import StudentHistory from "@/pages/StudentHistory";
import Reports from "@/pages/Reports";
import Settings from "@/pages/Settings";
import StrategicAnalysis from "@/pages/StrategicAnalysis";
import Auth from "@/pages/Auth";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();


const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <FinancialProvider>
                    <StudentProvider>
                      <AppLayout>
                        <Routes>
                          <Route path="/" element={<Dashboard />} />
                          <Route path="/fluxo-caixa" element={<CashFlow />} />
                          <Route path="/cantina" element={<Canteen />} />
                          <Route path="/analise-salarial" element={<SalaryAnalysis />} />
                          <Route path="/reservas" element={<Reserves />} />
                          <Route path="/alunos" element={<Students />} />
                          <Route path="/historico" element={<StudentHistory />} />
                          <Route path="/relatorios" element={<Reports />} />
                          <Route path="/configuracoes" element={<Settings />} />
                          <Route path="/analise-estrategica" element={<StrategicAnalysis />} />
                          <Route path="*" element={<NotFound />} />
                        </Routes>
                      </AppLayout>
                    </StudentProvider>
                  </FinancialProvider>
                </ProtectedRoute>
              }
            />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
