import {
  Alert,
  Box,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { operationsApi, getApiErrorMessage, type ContainerTrackingResponse } from '../api/client';

export function MovementHistoryPage() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<ContainerTrackingResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = () => {
    if (!query.trim()) return;
    setError(null);
    setResult(null);
    setLoading(true);
    operationsApi
      .searchContainer(query.trim())
      .then(setResult)
      .catch((e) => setError(getApiErrorMessage(e)))
      .finally(() => setLoading(false));
  };

  const formatDate = (s?: string) =>
    s ? new Date(s).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '—';

  return (
    <>
      <PageHeader
        title="Movement History"
        subtitle="Search by container number to view full movement history"
      />
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <TextField
            size="small"
            placeholder="Container number"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            sx={{ flex: 1, maxWidth: 320, '& .MuiOutlinedInput-root': { fontFamily: 'monospace' } }}
          />
          <Button variant="contained" onClick={handleSearch} disabled={loading}>
            {loading ? 'Loading...' : 'Search'}
          </Button>
        </Box>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {result && (
          <Box>
            <Typography variant="subtitle1" sx={{ mb: 1, fontFamily: 'monospace' }}>
              {result.containerNumber} — {result.status}
              {result.currentSlotCode && ` · Slot ${result.currentSlotCode}`}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Received: {formatDate(result.receivedAt)} — Gated out: {formatDate(result.gatedOutAt)}
            </Typography>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Movement history
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Type</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>From</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>To</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Completed</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {result.movements.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5}>No movements recorded</TableCell>
                    </TableRow>
                  ) : (
                    result.movements.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell sx={{ fontFamily: 'monospace' }}>{m.movementType}</TableCell>
                        <TableCell>{m.status}</TableCell>
                        <TableCell>{m.fromSlotCode ?? '—'}</TableCell>
                        <TableCell>{m.toSlotCode ?? '—'}</TableCell>
                        <TableCell>{formatDate(m.completedAt)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}
      </Paper>
    </>
  );
}
