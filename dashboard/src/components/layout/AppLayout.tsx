import { Badge, Box, Container, Dialog, DialogContent, DialogTitle, IconButton, List, ListItemButton, ListItemText, TextField, Tooltip, Typography } from '@mui/material';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { AuthHeader } from '../AuthHeader';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { Sidebar } from './Sidebar';
import { useAuth } from '../../context/AuthContext';
import { operationsApi } from '../../api/client';
import { normalizeRole } from '../../utils/roleHome';

const CLIENT_ALLOWED_PATHS = ['/client-home', '/client-container-detail', '/client-reports', '/client-requests', '/yard', '/movements', '/notifications'];
const CLIENT_ONLY_PATHS = ['/client-home', '/client-container-detail', '/client-reports', '/client-requests'];

export function AppLayout() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');

  const role = normalizeRole(user?.role);
  const isClient = role === 'CLIENT';
  const isAllowedForClient = CLIENT_ALLOWED_PATHS.some((p) => location.pathname === p || location.pathname.startsWith(`${p}/`));

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    let active = true;
    const load = async () => {
      try {
        const list = await operationsApi.getNotifications();
        if (!active) return;
        setUnreadCount(list.filter((n) => !n.read).length);
      } catch {
        if (active) setUnreadCount(0);
      }
    };
    void load();
    const timer = window.setInterval(() => {
      void load();
    }, 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isAuthenticated, role]);

  useEffect(() => {
    const onUnreadCount = (event: Event) => {
      const e = event as CustomEvent<{ count?: number }>;
      setUnreadCount(Math.max(0, Number(e.detail?.count ?? 0)));
    };
    window.addEventListener('notifications:unread-count', onUnreadCount as EventListener);
    return () => {
      window.removeEventListener('notifications:unread-count', onUnreadCount as EventListener);
    };
  }, []);

  const bellColor = useMemo(() => (unreadCount > 0 ? 'primary.main' : 'text.secondary'), [unreadCount]);
  const commandItems = useMemo(() => {
    const all = [
      { label: 'Dashboard', path: '/', roles: ['ADMIN', 'AGENT'] as string[] },
      { label: 'Operations Queue', path: '/agent-queue', roles: ['ADMIN', 'AGENT'] as string[] },
      { label: 'Admin Governance', path: '/admin-governance', roles: ['ADMIN'] as string[] },
      { label: 'Notifications', path: '/notifications', roles: ['ADMIN', 'AGENT', 'CLIENT'] as string[] },
      { label: 'Reports', path: '/reports', roles: ['ADMIN', 'AGENT'] as string[] },
      { label: 'Client Home', path: '/client-home', roles: ['CLIENT'] as string[] },
      { label: 'Client Requests', path: '/client-requests', roles: ['CLIENT'] as string[] },
      { label: 'Yard Slots', path: '/yard', roles: ['ADMIN', 'AGENT', 'CLIENT'] as string[] },
      { label: 'Movement History', path: '/movements', roles: ['ADMIN', 'AGENT', 'CLIENT'] as string[] },
    ];
    const q = commandQuery.trim().toLowerCase();
    return all
      .filter((i) => i.roles.includes(role || ''))
      .filter((i) => !q || i.label.toLowerCase().includes(q) || i.path.toLowerCase().includes(q));
  }, [commandQuery, role]);

  const commandActions = useMemo(() => {
    const actions = [
      {
        label: 'Mark all notifications read',
        roles: ['ADMIN', 'AGENT', 'CLIENT'] as string[],
        run: async () => {
          await operationsApi.markAllNotificationsRead();
          setUnreadCount(0);
          window.dispatchEvent(new CustomEvent('notifications:unread-count', { detail: { count: 0 } }));
        },
      },
    ];
    const q = commandQuery.trim().toLowerCase();
    return actions
      .filter((a) => a.roles.includes(role || ''))
      .filter((a) => !q || a.label.toLowerCase().includes(q));
  }, [commandQuery, role]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  /* Staff dashboard lives at /. Only clients are sent to their portal home. */
  if (location.pathname === '/' && isAuthenticated && isClient) {
    return <Navigate to="/client-home" replace />;
  }
  if (isClient && !isAllowedForClient) {
    return <Navigate to="/client-home" replace />;
  }
  if (!isClient && CLIENT_ONLY_PATHS.some((p) => location.pathname === p || location.pathname.startsWith(`${p}/`))) {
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
            {isAuthenticated && (
              <Tooltip title="Open command bar (Ctrl/Cmd+K)">
                <IconButton size="small" onClick={() => setCommandOpen(true)}>
                  <Box component="span" sx={{ display: 'flex', width: 22, height: 22 }} aria-hidden>
                    <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
                      <path d="M10.59 13.41 9.17 12l5.58-5.59L16.17 7l-5.58 5.59zM6 17h12v2H6zM6 5h12v2H6zM6 11h6v2H6z" />
                    </svg>
                  </Box>
                </IconButton>
              </Tooltip>
            )}
            {isAuthenticated && (
              <Tooltip title="Notifications">
                <IconButton size="small" onClick={() => navigate('/notifications')} sx={{ color: bellColor }}>
                  <Badge color="error" badgeContent={unreadCount} max={99}>
                    <Box component="span" sx={{ display: 'flex', width: 22, height: 22 }} aria-hidden>
                      <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
                        <path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22zm6-6V11a6 6 0 1 0-12 0v5L4 18v1h16v-1l-2-2z" />
                      </svg>
                    </Box>
                  </Badge>
                </IconButton>
              </Tooltip>
            )}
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
      <Dialog open={commandOpen} onClose={() => setCommandOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Global Command Bar</DialogTitle>
        <DialogContent dividers>
          <TextField
            autoFocus
            fullWidth
            placeholder="Type a page name or path..."
            value={commandQuery}
            onChange={(e) => setCommandQuery(e.target.value)}
            sx={{ mb: 1.5 }}
          />
          {commandItems.length === 0 && commandActions.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No results. Try a page name like "reports", "notifications", or "queue".
            </Typography>
          ) : (
            <List dense>
              {commandActions.map((item) => (
                <ListItemButton
                  key={item.label}
                  onClick={async () => {
                    await item.run();
                    setCommandOpen(false);
                    setCommandQuery('');
                  }}
                >
                  <ListItemText primary={item.label} secondary="Quick action" />
                </ListItemButton>
              ))}
              {commandItems.map((item) => (
                <ListItemButton
                  key={item.path}
                  onClick={() => {
                    setCommandOpen(false);
                    setCommandQuery('');
                    navigate(item.path);
                  }}
                >
                  <ListItemText primary={item.label} secondary={item.path} />
                </ListItemButton>
              ))}
            </List>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}
