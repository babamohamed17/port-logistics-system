import { Box, Container } from '@mui/material';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthHeader } from '../AuthHeader';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { Sidebar } from './Sidebar';
import { useAuth } from '../../context/AuthContext';

const CLIENT_FORBIDDEN_PATHS = ['/operations', '/clients', '/vessel-management'];

export function AppLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const role = (user?.role ?? '').toUpperCase();
  const isClient = role === 'CLIENT';
  const isForbidden = isClient && CLIENT_FORBIDDEN_PATHS.some((p) => location.pathname.startsWith(p));
  if (isForbidden) {
    return <Navigate to="/" replace />;
  }
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Sidebar />
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Box
          component="header"
          sx={{
            py: 1.5,
            px: 2,
            borderBottom: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          <Container maxWidth={false} sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 1 }}>
            <ThemeSwitcher />
            <LanguageSwitcher />
            <AuthHeader />
          </Container>
        </Box>
        <Box component="main" sx={{ flex: 1, py: 2, px: 2, overflow: 'auto' }}>
          <Container maxWidth="xl">
            <Outlet />
          </Container>
        </Box>
      </Box>
    </Box>
  );
}
