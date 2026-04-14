import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeModeProvider } from './context/ThemeModeContext';
import { OperationsEventProvider } from './context/OperationsEventContext';
import { AppThemeProvider } from './components/AppThemeProvider';
import { AppLayout } from './components/layout/AppLayout';
import {
  DashboardPage,
  OperationsPage,
  ContainerManagementPage,
  VesselSchedulePage,
  VesselManagementPage,
  YardSlotPage,
  RecentOperationsPage,
  MovementHistoryPage,
  ClientManagementPage,
  ReportsPage,
  UserManagementPage,
  ClientHomePage,
  ClientContainerDetailPage,
  ClientReportsPage,
  ClientRequestsPage,
  AgentQueuePage,
  AdminGovernancePage,
  NotificationsPage,
} from './pages';

function App() {
  return (
    <ThemeModeProvider>
      <AppThemeProvider>
        <AuthProvider>
          <OperationsEventProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<AppLayout />}>
                  <Route index element={<DashboardPage />} />
                  <Route path="client-home" element={<ClientHomePage />} />
                  <Route path="client-container-detail" element={<ClientContainerDetailPage />} />
                  <Route path="client-reports" element={<ClientReportsPage />} />
                  <Route path="client-requests" element={<ClientRequestsPage />} />
                  <Route path="agent-queue" element={<AgentQueuePage />} />
                  <Route path="admin-governance" element={<AdminGovernancePage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="operations" element={<OperationsPage />} />
                  <Route path="containers" element={<ContainerManagementPage />} />
                  <Route path="vessels" element={<VesselSchedulePage />} />
                  <Route path="vessel-management" element={<VesselManagementPage />} />
                  <Route path="yard" element={<YardSlotPage />} />
                  <Route path="activity" element={<RecentOperationsPage />} />
                  <Route path="movements" element={<MovementHistoryPage />} />
                  <Route path="clients" element={<ClientManagementPage />} />
                  <Route path="reports" element={<ReportsPage />} />
                  <Route path="user-management" element={<UserManagementPage />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </OperationsEventProvider>
        </AuthProvider>
      </AppThemeProvider>
    </ThemeModeProvider>
  );
}

export default App;
