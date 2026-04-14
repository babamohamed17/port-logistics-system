import { Alert, Button, Chip, Paper, Skeleton, Stack, Typography } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { analyticsApi, getApiErrorMessage, operationsApi } from '../api/client';

type SourceState = 'UP' | 'DOWN' | 'UNKNOWN';

export function DashboardSyncStatus() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [analyticsState, setAnalyticsState] = useState<SourceState>('UNKNOWN');
  const [operationsState, setOperationsState] = useState<SourceState>('UNKNOWN');

  const check = async () => {
    setLoading(true);
    setError(null);
    let a: SourceState = 'DOWN';
    let o: SourceState = 'DOWN';
    try {
      await Promise.all([
        analyticsApi.getContainersInside().then(() => { a = 'UP'; }).catch(() => { a = 'DOWN'; }),
        operationsApi.getMovements({ page: 0, size: 1 }).then(() => { o = 'UP'; }).catch(() => { o = 'DOWN'; }),
      ]);
      setAnalyticsState(a);
      setOperationsState(o);
      setLastSyncedAt(new Date());
      if (a === 'DOWN' || o === 'DOWN') {
        setError('Some data sources are unavailable. Retry sync or check backend services.');
      }
    } catch (e) {
      setError(getApiErrorMessage(e));
      setAnalyticsState('DOWN');
      setOperationsState('DOWN');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void check();
  }, []);

  const healthy = useMemo(() => analyticsState === 'UP' && operationsState === 'UP', [analyticsState, operationsState]);

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
        <Typography variant="h6">Data Source Status</Typography>
        <Button size="small" variant="outlined" onClick={check} disabled={loading}>Retry sync</Button>
      </Stack>
      {loading ? (
        <Stack spacing={1}>
          <Skeleton variant="text" width="65%" />
          <Skeleton variant="text" width="45%" />
          <Skeleton variant="rounded" height={28} />
        </Stack>
      ) : (
        <Stack spacing={1}>
          <Typography variant="body2">
            Last synced at: {lastSyncedAt ? lastSyncedAt.toLocaleString() : '—'}
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center">
            <Chip size="small" label={`Analytics: ${analyticsState}`} color={analyticsState === 'UP' ? 'success' : 'default'} />
            <Chip size="small" label={`Operations: ${operationsState}`} color={operationsState === 'UP' ? 'success' : 'default'} />
            <Chip size="small" label={healthy ? 'Overall: HEALTHY' : 'Overall: DEGRADED'} color={healthy ? 'success' : 'warning'} />
          </Stack>
          {error && (
            <Alert severity="warning" sx={{ mt: 1 }}>
              {error}
            </Alert>
          )}
        </Stack>
      )}
    </Paper>
  );
}
