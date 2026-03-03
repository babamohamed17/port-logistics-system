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
import { operationsApi, type ContainerTrackingResponse } from '../api/client';

export function ContainerSearch() {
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
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  const formatDate = (s?: string) =>
    s ? new Date(s).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '—';

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom sx={{ letterSpacing: '0.05em' }}>
        Container tracking
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <TextField
          size="small"
          placeholder="Container number"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          sx={{ flex: 1, '& .MuiOutlinedInput-root': { fontFamily: 'monospace' } }}
        />
        <Button variant="contained" onClick={handleSearch} disabled={loading}>
          {loading ? 'Searching...' : 'Search'}
        </Button>
      </Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {result && (
        <Box>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            {result.containerNumber} · {result.size} ft · {result.type} ·{' '}
            <Typography component="span" color="primary.main" sx={{ fontFamily: 'monospace' }}>
              {result.status}
            </Typography>
            {result.currentSlotCode && ` · Slot ${result.currentSlotCode}`}
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block">
            Received: {formatDate(result.receivedAt)} — Gated out: {formatDate(result.gatedOutAt)}
          </Typography>
          <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
            Recent movements
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Type</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>From</TableCell>
                  <TableCell>To</TableCell>
                  <TableCell>Completed</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {result.movements.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5}>No movements</TableCell>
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
  );
}
