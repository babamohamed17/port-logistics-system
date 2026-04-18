import {
  Box,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  useTheme,
} from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { normalizeRole } from '../../utils/roleHome';

function DashboardIcon() {
  return (
    <Box component="span" sx={{ display: 'flex', width: 24, height: 24 }} aria-hidden>
      <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
        <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
      </svg>
    </Box>
  );
}
function OperationsIcon() {
  return (
    <Box component="span" sx={{ display: 'flex', width: 24, height: 24 }} aria-hidden>
      <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
        <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
      </svg>
    </Box>
  );
}
function ContainerIcon() {
  return (
    <Box component="span" sx={{ display: 'flex', width: 24, height: 24 }} aria-hidden>
      <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
        <path d="M20 2H4c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 18H4V4h16v16zM18 6H6v2h12V6zm0 4H6v2h12v-2zm0 4H6v2h12v-2z" />
      </svg>
    </Box>
  );
}
function ScheduleIcon() {
  return (
    <Box component="span" sx={{ display: 'flex', width: 24, height: 24 }} aria-hidden>
      <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
        <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" />
      </svg>
    </Box>
  );
}
function YardIcon() {
  return (
    <Box component="span" sx={{ display: 'flex', width: 24, height: 24 }} aria-hidden>
      <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
        <path d="M3 3v8h8V3H3zm6 6H5V5h4v4zm-6 4v8h8v-8H3zm6 6H5v-4h4v4zm4-16v8h8V3h-8zm6 6h-4V5h4v4zm-6 4v8h8v-8h-8zm6 6h-4v-4h4v4z" />
      </svg>
    </Box>
  );
}
function ActivityIcon() {
  return (
    <Box component="span" sx={{ display: 'flex', width: 24, height: 24 }} aria-hidden>
      <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
        <path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z" />
      </svg>
    </Box>
  );
}
function MovementIcon() {
  return (
    <Box component="span" sx={{ display: 'flex', width: 24, height: 24 }} aria-hidden>
      <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
        <path d="M23 8c0 1.1-.9 2-2 2-.45 0-.87-.2-1.16-.51l-2.44-2.43c.05-.16.08-.33.08-.51 0-.9-.72-1.64-1.63-1.64-.18 0-.35.03-.51.08L13.51 4.8c.31-.29.51-.71.51-1.16 0-1.1-.9-2-2-2s-2 .9-2 2c0 .18.03.35.08.51L6.8 8.49c-.29-.31-.71-.51-1.16-.51-1.1 0-2 .9-2 2s.9 2 2 2c.18 0 .35-.03.51-.08l2.43 2.44c-.31.29-.51.71-.51 1.16 0 1.1.9 2 2 2s2-.9 2-2c0-.18-.03-.35-.08-.51l2.44-2.43c.29.31.71.51 1.16.51 1.1 0 2-.9 2-2z" />
      </svg>
    </Box>
  );
}
function PeopleIcon() {
  return (
    <Box component="span" sx={{ display: 'flex', width: 24, height: 24 }} aria-hidden>
      <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
        <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
      </svg>
    </Box>
  );
}
function ReportIcon() {
  return (
    <Box component="span" sx={{ display: 'flex', width: 24, height: 24 }} aria-hidden>
      <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
        <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" />
      </svg>
    </Box>
  );
}

/** Strict client portal routes. */
const CLIENT_ALLOWED_PATHS = ['/client-home', '/client-container-detail', '/client-reports', '/client-requests', '/yard', '/movements', '/notifications'];
const CLIENT_ONLY_PATHS = ['/client-home', '/client-container-detail', '/client-reports', '/client-requests'];

const navItems: { path: string; labelKey: string; icon: React.ReactNode; adminOnly?: boolean }[] = [
  { path: '/', labelKey: 'nav.dashboard', icon: <DashboardIcon /> },
  { path: '/operations', labelKey: 'nav.operations', icon: <OperationsIcon /> },
  { path: '/containers', labelKey: 'nav.containerManagement', icon: <ContainerIcon /> },
  { path: '/vessels', labelKey: 'nav.vesselSchedule', icon: <ScheduleIcon /> },
  { path: '/vessel-management', labelKey: 'nav.vesselManagement', icon: <ScheduleIcon /> },
  { path: '/yard', labelKey: 'nav.yardSlots', icon: <YardIcon /> },
  { path: '/activity', labelKey: 'nav.recentOperations', icon: <ActivityIcon /> },
  { path: '/movements', labelKey: 'nav.movementHistory', icon: <MovementIcon /> },
  { path: '/clients', labelKey: 'nav.clientManagement', icon: <PeopleIcon /> },
  { path: '/reports', labelKey: 'nav.reports', icon: <ReportIcon /> },
  { path: '/agent-queue', labelKey: 'nav.agentQueue', icon: <OperationsIcon /> },
  { path: '/admin-governance', labelKey: 'nav.adminGovernance', icon: <PeopleIcon />, adminOnly: true },
  { path: '/user-management', labelKey: 'nav.userManagement', icon: <PeopleIcon />, adminOnly: true },
  { path: '/notifications', labelKey: 'nav.notifications', icon: <ActivityIcon /> },
  { path: '/client-home', labelKey: 'nav.clientHome', icon: <DashboardIcon /> },
  { path: '/client-container-detail', labelKey: 'nav.clientContainerDetail', icon: <ContainerIcon /> },
  { path: '/client-reports', labelKey: 'nav.clientReports', icon: <ReportIcon /> },
  { path: '/client-requests', labelKey: 'nav.clientRequests', icon: <OperationsIcon /> },
];

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const { t } = useTranslation();
  const { user } = useAuth();
  const isRtl = theme.direction === 'rtl';
  const role = normalizeRole(user?.role);
  const isClient = role === 'CLIENT';
  const isAdmin = role === 'ADMIN';
  const visibleItems = navItems.filter((item) => {
    if (item.adminOnly) return isAdmin;
    if (isClient) return CLIENT_ALLOWED_PATHS.includes(item.path);
    if (CLIENT_ONLY_PATHS.includes(item.path)) return false;
    return true;
  });

  return (
    <Box
      sx={{
        width: 260,
        flexShrink: 0,
        borderRight: isRtl ? 0 : '1px solid',
        borderLeft: isRtl ? '1px solid' : 0,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography
          variant="h6"
          sx={{
            fontFamily: theme.typography.fontFamily,
            fontWeight: 700,
            letterSpacing: '0.1em',
            color: 'primary.main',
          }}
        >
          {t('app.title')}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {t('app.subtitle')}
        </Typography>
      </Box>
      <List component="nav" dense sx={{ py: 1, flex: 1 }}>
        {visibleItems.map((item) => {
          const active =
            item.path === '/'
              ? location.pathname === '/'
              : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
          return (
            <ListItemButton
              key={item.path}
              selected={active}
              onClick={() => navigate(item.path)}
              sx={{
                mx: 1,
                borderRadius: 1,
                mb: 0.5,
                '&.Mui-selected': {
                  bgcolor: 'rgba(255, 152, 0, 0.15)',
                  borderLeft: isRtl ? 0 : '3px solid',
                  borderRight: isRtl ? '3px solid' : 0,
                  borderColor: 'primary.main',
                  '&:hover': { bgcolor: 'rgba(255, 152, 0, 0.2)' },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: active ? 'primary.main' : 'text.secondary' }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={t(item.labelKey)}
                primaryTypographyProps={{
                  variant: 'body2',
                  fontWeight: active ? 600 : 400,
                }}
              />
            </ListItemButton>
          );
        })}
      </List>
    </Box>
  );
}
