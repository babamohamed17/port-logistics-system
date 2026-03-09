import { Paper, Typography } from '@mui/material';
import { PageHeader } from '../components/layout/PageHeader';
import { ContainerSearch } from '../components/ContainerSearch';

export function ContainerManagementPage() {
  return (
    <>
      <PageHeader
        title="Container Management"
        subtitle="Search and track containers by number; view status, slot, and movement history"
      />
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Enter a container number to retrieve current status, yard position, and full movement history.
        </Typography>
        <ContainerSearch />
      </Paper>
    </>
  );
}
