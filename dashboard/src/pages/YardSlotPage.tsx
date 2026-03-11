import { Grid, Paper, Skeleton, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader';
import { TerminalYardVisualization } from '../components/TerminalYardVisualization';
import { analyticsApi, type YardOccupancyKpi } from '../api/client';

export function YardSlotPage() {
  const { t } = useTranslation();
  const [occupancy, setOccupancy] = useState<YardOccupancyKpi | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    analyticsApi
      .getYardOccupancy()
      .then((d) => !cancelled && setOccupancy(d))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  return (
    <>
      <PageHeader
        title={t('yard.title')}
        subtitle={t('yard.subtitle')}
      />
      <Grid container spacing={2}>
        <Grid item xs={12} md={4}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: 1 }}>
              {t('yard.yardOccupancy')}
            </Typography>
            {loading ? (
              <Skeleton width={120} height={48} sx={{ mt: 1 }} />
            ) : occupancy ? (
              <>
                <Typography variant="h4" sx={{ fontFamily: 'monospace', color: 'primary.main', mt: 0.5 }}>
                  {occupancy.occupancyRatePercent.toFixed(1)}%
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {t('yard.occupiedTotal', { occupied: occupancy.occupiedSlots, total: occupancy.totalSlots })}
                </Typography>
              </>
            ) : null}
          </Paper>
        </Grid>
        <Grid item xs={12} md={8}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom sx={{ letterSpacing: '0.05em' }}>
              {t('yard.terminalGrid')}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {t('yard.gridLegend')}
            </Typography>
            <TerminalYardVisualization />
          </Paper>
        </Grid>
      </Grid>
    </>
  );
}
