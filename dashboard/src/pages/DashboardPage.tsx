import { Box, Grid } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader';
import { KPICards } from '../components/KPICards';
import { ThroughputChart } from '../components/ThroughputChart';
import { VesselLoadChart } from '../components/VesselLoadChart';
import { ContainerSearch } from '../components/ContainerSearch';
import { VesselScheduleTable } from '../components/VesselScheduleTable';
import { LiveActivityFeed } from '../components/LiveActivityFeed';
import { ClientStatsWidget } from '../components/ClientStatsWidget';
import { RoleQuickActions } from '../components/RoleQuickActions';
import { DashboardSyncStatus } from '../components/DashboardSyncStatus';
import { EtaPredictionWidget } from '../components/EtaPredictionWidget';

export function DashboardPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle')}
      />
      <Box sx={{ mb: 3 }}>
        <KPICards />
      </Box>
      <RoleQuickActions />
      <Box sx={{ mb: 2 }}>
        <DashboardSyncStatus />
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
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6} lg={4}>
          <ClientStatsWidget />
        </Grid>
        <Grid item xs={12} md={6} lg={4}>
          <EtaPredictionWidget />
        </Grid>
      </Grid>
    </>
  );
}
