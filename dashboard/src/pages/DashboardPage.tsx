import { Box, Grid } from '@mui/material';
import { PageHeader } from '../components/layout/PageHeader';
import { KPICards } from '../components/KPICards';
import { ThroughputChart } from '../components/ThroughputChart';
import { VesselLoadChart } from '../components/VesselLoadChart';
import { ContainerSearch } from '../components/ContainerSearch';
import { VesselScheduleTable } from '../components/VesselScheduleTable';
import { LiveActivityFeed } from '../components/LiveActivityFeed';

export function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Terminal KPIs, throughput, vessel load, and live activity (updates in real time via SSE)"
      />
      <Box sx={{ mb: 3 }}>
        <KPICards />
      </Box>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} lg={6}>
          <ThroughputChart />
        </Grid>
        <Grid item xs={12} lg={3}>
          <VesselLoadChart />
        </Grid>
        <Grid item xs={12} lg={3}>
          <ContainerSearch />
        </Grid>
      </Grid>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} lg={6}>
          <LiveActivityFeed />
        </Grid>
        <Grid item xs={12} lg={6}>
          <VesselScheduleTable />
        </Grid>
      </Grid>
    </>
  );
}
