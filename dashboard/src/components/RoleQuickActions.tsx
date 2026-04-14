import { Alert, Button, Grid, Paper, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { listUsers } from '../api/auth';

export function RoleQuickActions() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const role = (user?.role ?? '').toUpperCase();
  const isAdmin = role === 'ADMIN';
  const isAgent = role === 'AGENT';
  const [pendingApprovals, setPendingApprovals] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!isAdmin) return;
    listUsers()
      .then((users) => {
        if (cancelled) return;
        setPendingApprovals(users.filter((u) => !u.approved).length);
      })
      .catch(() => {
        if (!cancelled) setPendingApprovals(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  const actions = useMemo(() => {
    if (isAdmin) {
      return [
        { to: '/user-management', label: t('quick.adminUsers') },
        { to: '/admin-governance', label: t('quick.adminGovernance') },
        { to: '/clients', label: t('quick.adminClients') },
        { to: '/vessel-management', label: t('quick.adminVessels') },
        { to: '/reports', label: t('quick.adminReports') },
      ];
    }
    if (isAgent) {
      return [
        { to: '/operations', label: t('quick.agentOperations') },
        { to: '/containers', label: t('quick.agentSearch') },
        { to: '/yard', label: t('quick.agentYard') },
        { to: '/movements', label: t('quick.agentMovements') },
      ];
    }
    return [];
  }, [isAdmin, isAgent, t]);

  if (!isAdmin && !isAgent) return null;

  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>
        {t('quick.title')}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {isAdmin ? t('quick.adminSubtitle') : t('quick.agentSubtitle')}
      </Typography>

      {isAdmin && pendingApprovals != null && pendingApprovals > 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {t('quick.pendingApprovals', { count: pendingApprovals })}
        </Alert>
      )}

      <Grid container spacing={1}>
        {actions.map((a) => (
          <Grid item xs={12} sm={6} md={3} key={a.to}>
            <Stack direction="row">
              <Button component={RouterLink} to={a.to} variant="outlined" fullWidth>
                {a.label}
              </Button>
            </Stack>
          </Grid>
        ))}
      </Grid>
    </Paper>
  );
}
