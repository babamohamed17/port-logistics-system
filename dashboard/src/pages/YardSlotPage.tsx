import { Grid, Paper, Skeleton, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { TerminalYardVisualization } from '../components/TerminalYardVisualization';
import { analyticsApi, type YardOccupancyKpi } from '../api/client';

export function YardSlotPage() {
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
        title="Yard Slot Visualization"
        subtitle="Terminal grid: click a slot to view details and container information. Data from operations service."
      />
      <Grid container spacing={2}>
        <Grid item xs={12} md={4}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: 1 }}>
              Yard occupancy
            </Typography>
            {loading ? (
              <Skeleton width={120} height={48} sx={{ mt: 1 }} />
            ) : occupancy ? (
              <>
                <Typography variant="h4" sx={{ fontFamily: 'monospace', color: 'primary.main', mt: 0.5 }}>
                  {occupancy.occupancyRatePercent.toFixed(1)}%
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {occupancy.occupiedSlots} occupied / {occupancy.totalSlots} total slots
                </Typography>
              </>
            ) : null}
          </Paper>
        </Grid>
        <Grid item xs={12} md={8}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom sx={{ letterSpacing: '0.05em' }}>
              Terminal grid
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Green = free, orange = occupied, red = blocked/maintenance. Click a slot for details.
            </Typography>
            <TerminalYardVisualization />
          </Paper>
        </Grid>
      </Grid>
    </>
  );
}
