import { Alert, Box, Button, Chip, List, ListItem, ListItemText, Paper, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { getApiErrorMessage, operationsApi, type ContainerTrackingResponse } from '../api/client';

export function ClientContainerDetailPage() {
  const [containerNumber, setContainerNumber] = useState('');
  const [data, setData] = useState<ContainerTrackingResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const onSearch = () => {
    const value = containerNumber.trim();
    if (!value) return;
    setError(null);
    setSuccess(null);
    setLoading(true);
    operationsApi.searchContainer(value)
      .then(setData)
      .catch((e) => setError(getApiErrorMessage(e)))
      .finally(() => setLoading(false));
  };

  const createPickupRequest = async () => {
    if (!data?.containerNumber) return;
    setSubmitLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await operationsApi.createClientRequest({
        requestType: 'PICKUP',
        containerNumber: data.containerNumber,
        reason: `Pickup requested from container detail for ${data.containerNumber}`,
      });
      setSuccess('Pickup request created successfully.');
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <>
      <PageHeader title="Container Detail" subtitle="Timeline and current operational context for your container." />
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <TextField
            size="small"
            label="Container number"
            value={containerNumber}
            onChange={(e) => setContainerNumber(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSearch()}
            sx={{ maxWidth: 320 }}
          />
          <Chip label={loading ? 'Searching...' : 'Search'} clickable onClick={onSearch} />
        </Stack>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      {data && (
        <GridContent data={data} onCreatePickup={createPickupRequest} submitLoading={submitLoading} />
      )}
    </>
  );
}

function GridContent({
  data,
  onCreatePickup,
  submitLoading,
}: {
  data: ContainerTrackingResponse;
  onCreatePickup: () => void;
  submitLoading: boolean;
}) {
  return (
    <Stack spacing={2}>
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }} spacing={1}>
          <Box>
            <Typography variant="h6" sx={{ fontFamily: 'monospace' }}>{data.containerNumber}</Typography>
            <Typography variant="body2" color="text.secondary">
              Size {data.size} • Type {data.type}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Chip label={data.status} color="primary" />
            {data.currentSlotCode && <Chip label={`Slot ${data.currentSlotCode}`} />}
          </Stack>
        </Stack>
        <Typography variant="body2" sx={{ mt: 1 }}>
          Vessel link: {extractVesselHint(data) ?? 'Not currently linked'}
        </Typography>
        <Box sx={{ mt: 1.5 }}>
          <Button variant="contained" size="small" onClick={onCreatePickup} disabled={submitLoading}>
            {submitLoading ? 'Submitting...' : 'Request pickup/gate-out'}
          </Button>
        </Box>
      </Paper>

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>Timeline</Typography>
        {data.movements.length === 0 ? (
          <Typography variant="body2" color="text.secondary">No timeline events yet.</Typography>
        ) : (
          <List dense>
            {data.movements.map((m) => (
              <ListItem key={m.id} divider>
                <ListItemText
                  primary={`${m.movementType} • ${m.status}`}
                  secondary={`${m.fromSlotCode ?? '-'} -> ${m.toSlotCode ?? '-'} • ${m.completedAt ? new Date(m.completedAt).toLocaleString() : '-'}`}
                />
              </ListItem>
            ))}
          </List>
        )}
      </Paper>
    </Stack>
  );
}

function extractVesselHint(data: ContainerTrackingResponse): string | null {
  const vesselMove = data.movements.find((m) => (m.movementType === 'LOAD' || m.movementType === 'DISCHARGE') && !!m.vesselName);
  if (!vesselMove) return null;
  return `${vesselMove.vesselName} (${vesselMove.movementType})`;
}
