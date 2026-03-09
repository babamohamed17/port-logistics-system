import { Card, CardContent, Grid, Skeleton, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { analyticsApi, type DashboardKpis } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useOperationsEvents } from '../context/OperationsEventContext';

export function KPICards() {
  const { token, logout } = useAuth();
  const { lastEventAt } = useOperationsEvents();
  const [data, setData] = useState<DashboardKpis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError('Unauthorized');
      setLoading(false);
      setData(null);
      return;
    }
    let cancelled = false;
    setError(null);
    setLoading(true);
    analyticsApi
      .getDashboard(30)
      .then((d) => !cancelled && (setData(d), setError(null)))
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
          if (String(e).includes('Unauthorized')) logout();
        }
      })
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [token, logout, lastEventAt]);

  if (error) {
    const isUnauthorized = error.includes('Unauthorized');
    return (
      <Typography color="error" sx={{ py: 2 }} component="div">
        {isUnauthorized
          ? 'Log in to view KPIs.'
          : 'Failed to load KPIs. Are you logged in?'}
        <br />
        <Typography component="span" variant="body2" color="text.secondary">
          {isUnauthorized
            ? 'Use LOGIN or REGISTER above. If you see this while logged in, click LOGOUT then LOGIN again to refresh your token.'
            : error}
        </Typography>
        {!isUnauthorized && (
          <>
            <br />
            <Typography component="span" variant="body2" sx={{ mt: 1, display: 'block' }}>
              If the backend is not running, start it with Docker from the project root:{' '}
              <code>docker-compose up -d</code>
            </Typography>
          </>
        )}
      </Typography>
    );
  }

  const kpis = [
    {
      label: 'Containers in terminal',
      value: data?.containersInside?.count ?? 0,
      sub: data ? `${data.containersInside.teu} TEU` : '',
      color: '#00bcd4',
    },
    {
      label: 'Yard occupancy',
      value: data?.yardOccupancy?.occupancyRatePercent ?? 0,
      sub: data
        ? `${data.yardOccupancy.occupiedSlots} / ${data.yardOccupancy.totalSlots} slots`
        : '',
      suffix: '%',
      color: '#ff9800',
    },
    {
      label: 'Avg dwell time (h)',
      value: data?.averageDwellTime?.averageDwellTimeHours ?? 0,
      sub: data ? `from ${data.averageDwellTime.containersMeasured} containers` : '',
      color: '#4caf50',
    },
  ];

  return (
    <Grid container spacing={2}>
      {kpis.map((kpi) => (
        <Grid item xs={12} sm={4} key={kpi.label}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: 1 }}>
                {kpi.label}
              </Typography>
              {loading ? (
                <Skeleton width={80} height={48} />
              ) : (
                <Typography
                  variant="h4"
                  sx={{
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    color: kpi.color,
                    mt: 0.5,
                  }}
                >
                  {typeof kpi.value === 'number' && kpi.value % 1 !== 0
                    ? kpi.value.toFixed(2)
                    : kpi.value}
                  {kpi.suffix ?? ''}
                </Typography>
              )}
              {kpi.sub && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {kpi.sub}
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}
