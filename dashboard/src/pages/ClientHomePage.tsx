import { Alert, Chip, Grid, List, ListItem, ListItemText, Paper, Stack, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { analyticsApi, getApiErrorMessage, operationsApi, type ClientAlertDto, type MovementListItemDto } from '../api/client';

export function ClientHomePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [containersInTerminal, setContainersInTerminal] = useState<number>(0);
  const [teu, setTeu] = useState<number>(0);
  const [avgDwell, setAvgDwell] = useState<number>(0);
  const [movements, setMovements] = useState<MovementListItemDto[]>([]);
  const [alerts, setAlerts] = useState<ClientAlertDto[]>([]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    Promise.all([
      analyticsApi.getContainersInside(),
      analyticsApi.getAverageDwellTime(),
      operationsApi.getMovements({ page: 0, size: 10 }),
      operationsApi.getClientAlerts(),
    ])
      .then(([inside, dwell, movementPage, alertItems]) => {
        if (!mounted) return;
        setContainersInTerminal(inside.count ?? 0);
        setTeu(inside.teu ?? 0);
        setAvgDwell(dwell.averageDwellTimeHours ?? 0);
        setMovements(movementPage.content ?? []);
        setAlerts(alertItems ?? []);
      })
      .catch((e) => mounted && setError(getApiErrorMessage(e)))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <>
      <PageHeader title="Client Home" subtitle="Your containers, KPIs, and latest operations." />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading && <Alert severity="info" sx={{ mb: 2 }}>Loading client dashboard...</Alert>}

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12} md={4}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">My containers in terminal</Typography>
            <Typography variant="h4">{containersInTerminal}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">My TEU</Typography>
            <Typography variant="h4">{teu}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">My avg dwell time</Typography>
            <Typography variant="h4">{avgDwell.toFixed(2)} h</Typography>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid item xs={12} lg={7}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Last 10 movements</Typography>
            {movements.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No movements found.</Typography>
            ) : (
              <List dense>
                {movements.map((m) => (
                  <ListItem key={m.id} divider>
                    <ListItemText
                      primary={`${m.containerNumber ?? '-'} • ${m.movementType ?? '-'} • ${m.status ?? '-'}`}
                      secondary={`${m.fromSlotCode ?? '-'} -> ${m.toSlotCode ?? '-'}${m.vesselName ? ` • ${m.vesselName}` : ''}`}
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Paper>
        </Grid>
        <Grid item xs={12} lg={5}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Alerts / Exceptions</Typography>
            {alerts.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No active alerts.</Typography>
            ) : (
              <Stack direction="column" spacing={1}>
                {alerts.map((a, idx) => (
                  <Stack key={`${a.code}-${idx}`} direction="row" justifyContent="space-between" alignItems="center">
                    <Stack>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{a.message}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {a.code}{a.updatedAt ? ` • updated ${new Date(a.updatedAt).toLocaleString()}` : ''}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip size="small" label={a.severity} />
                      <Chip size="small" color="warning" label={a.count} />
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>
      </Grid>
    </>
  );
}
