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
  YardSlotPage,
  RecentOperationsPage,
  MovementHistoryPage,
  ClientManagementPage,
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
                  <Route path="operations" element={<OperationsPage />} />
                  <Route path="containers" element={<ContainerManagementPage />} />
                  <Route path="vessels" element={<VesselSchedulePage />} />
                  <Route path="yard" element={<YardSlotPage />} />
                  <Route path="activity" element={<RecentOperationsPage />} />
                  <Route path="movements" element={<MovementHistoryPage />} />
                  <Route path="clients" element={<ClientManagementPage />} />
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
