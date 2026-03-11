import { Card, CardContent, Grid, Skeleton, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { analyticsApi, type DashboardKpis } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useOperationsEvents } from '../context/OperationsEventContext';

export function KPICards() {
  const { t } = useTranslation();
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
          ? t('kpi.loginToView')
          : t('kpi.failedToLoad')}
        <br />
        <Typography component="span" variant="body2" color="text.secondary">
          {isUnauthorized
            ? t('kpi.useLoginRegister')
            : error}
        </Typography>
        {!isUnauthorized && (
          <>
            <br />
            <Typography component="span" variant="body2" sx={{ mt: 1, display: 'block' }}>
              {t('kpi.backendHint')}{' '}
              <code>docker-compose up -d</code>
            </Typography>
          </>
        )}
      </Typography>
    );
  }

  const kpis = [
    {
      label: t('kpi.containersInTerminal'),
      value: data?.containersInside?.count ?? 0,
      sub: data ? `${data.containersInside.teu} TEU` : '',
      color: '#00bcd4',
    },
    {
      label: t('kpi.yardOccupancy'),
      value: data?.yardOccupancy?.occupancyRatePercent ?? 0,
      sub: data
        ? t('kpi.occupancySub', { occupied: data.yardOccupancy.occupiedSlots, total: data.yardOccupancy.totalSlots })
        : '',
      suffix: '%',
      color: '#ff9800',
    },
    {
      label: t('kpi.avgDwellTime'),
      value: data?.averageDwellTime?.averageDwellTimeHours ?? 0,
      sub: data ? t('kpi.fromContainers', { count: data.averageDwellTime.containersMeasured }) : '',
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
