import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { getApiErrorMessage, operationsApi, type ClientRequestDto } from '../api/client';
import { PageHeader } from '../components/layout/PageHeader';

export function ClientRequestsPage() {
  const [requestType, setRequestType] = useState<'PICKUP' | 'GATE_OUT'>('PICKUP');
  const [containerNumber, setContainerNumber] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [requests, setRequests] = useState<ClientRequestDto[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<ClientRequestDto | null>(null);

  const loadRequests = () => {
    operationsApi.getClientRequests()
      .then(setRequests)
      .catch((e) => setError(getApiErrorMessage(e)));
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const openRequestDetail = async (id: number) => {
    setError(null);
    try {
      const details = await operationsApi.getClientRequest(id);
      setSelectedRequest(details);
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  const cancelRequest = async (id: number) => {
    setError(null);
    setSuccess(null);
    try {
      await operationsApi.cancelClientRequest(id);
      setSuccess('Request cancelled.');
      loadRequests();
      if (selectedRequest?.id === id) {
        const refreshed = await operationsApi.getClientRequest(id).catch(() => null);
        setSelectedRequest(refreshed);
      }
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  const onSubmit = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await operationsApi.createClientRequest({
        requestType,
        containerNumber: containerNumber.trim() || undefined,
        reason: reason.trim() || undefined,
      });
      setContainerNumber('');
      setReason('');
      setSuccess('Request submitted successfully.');
      loadRequests();
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeader title="Client Requests" subtitle="Create pickup/gate-out requests and track status history." />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>New request</Typography>
        <Stack spacing={2}>
          <FormControl size="small" sx={{ maxWidth: 240 }}>
            <InputLabel>Request type</InputLabel>
            <Select
              value={requestType}
              label="Request type"
              onChange={(e) => setRequestType(e.target.value as 'PICKUP' | 'GATE_OUT')}
            >
              <MenuItem value="PICKUP">PICKUP</MenuItem>
              <MenuItem value="GATE_OUT">GATE_OUT</MenuItem>
            </Select>
          </FormControl>
          <TextField
            label="Container number (optional)"
            size="small"
            value={containerNumber}
            onChange={(e) => setContainerNumber(e.target.value)}
            sx={{ maxWidth: 320 }}
          />
          <TextField
            label="Reason"
            size="small"
            multiline
            minRows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Box>
            <Button variant="contained" onClick={onSubmit} disabled={loading}>
              {loading ? 'Submitting...' : 'Submit request'}
            </Button>
          </Box>
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Request status history</Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Container</TableCell>
              <TableCell>Created</TableCell>
              <TableCell>History</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {requests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>No requests yet.</TableCell>
              </TableRow>
            ) : requests.map((req) => (
              <TableRow key={req.id}>
                <TableCell>{req.id}</TableCell>
                <TableCell>{req.requestType}</TableCell>
                <TableCell><Chip size="small" label={req.status} /></TableCell>
                <TableCell>{req.containerNumber ?? '-'}</TableCell>
                <TableCell>{req.createdAt ? new Date(req.createdAt).toLocaleString() : '-'}</TableCell>
                <TableCell>
                  <Stack spacing={0.5}>
                    {req.history?.map((h, idx) => (
                      <Typography key={idx} variant="caption" color="text.secondary">
                        {h.toStatus} • {h.changedAt ? new Date(h.changedAt).toLocaleString() : '-'}
                      </Typography>
                    ))}
                  </Stack>
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1}>
                    <Button size="small" variant="outlined" onClick={() => openRequestDetail(req.id)}>
                      Details
                    </Button>
                    {req.status === 'PENDING' && (
                      <Button size="small" color="error" onClick={() => cancelRequest(req.id)}>
                        Cancel
                      </Button>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      <Dialog open={!!selectedRequest} onClose={() => setSelectedRequest(null)} maxWidth="md" fullWidth>
        <DialogTitle>Request Details</DialogTitle>
        <DialogContent dividers>
          {selectedRequest && (
            <Stack spacing={1.25}>
              <Typography variant="body2"><strong>ID:</strong> {selectedRequest.id}</Typography>
              <Typography variant="body2"><strong>Type:</strong> {selectedRequest.requestType}</Typography>
              <Typography variant="body2"><strong>Status:</strong> {selectedRequest.status}</Typography>
              <Typography variant="body2"><strong>Container:</strong> {selectedRequest.containerNumber ?? '-'}</Typography>
              <Typography variant="body2"><strong>Reason:</strong> {selectedRequest.reason ?? '-'}</Typography>
              <Typography variant="subtitle2" sx={{ mt: 1 }}>Transition log</Typography>
              <Stack spacing={0.75}>
                {(selectedRequest.history ?? []).map((h, idx) => (
                  <Typography variant="caption" key={idx} color="text.secondary">
                    {h.fromStatus ?? '—'} {'->'} {h.toStatus} • {h.changedBy ?? 'system'} • {h.changedAt ? new Date(h.changedAt).toLocaleString() : '-'}{h.note ? ` • ${h.note}` : ''}
                  </Typography>
                ))}
              </Stack>
            </Stack>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
