import { Alert, Box, Button, Paper, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { analyticsApi, getApiErrorMessage, operationsApi } from '../api/client';
import { buildReportPdf } from '../utils/reportPdf';

function toIsoStartOfDay(dateStr: string): string {
  if (!dateStr) return '';
  return `${dateStr}T00:00:00.000Z`;
}
function toIsoEndOfDay(dateStr: string): string {
  if (!dateStr) return '';
  return `${dateStr}T23:59:59.999Z`;
}

export function ClientReportsPage() {
  const [periodFrom, setPeriodFrom] = useState('');
  const [periodTo, setPeriodTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const clearFeedback = () => {
    setError(null);
    setSuccess(null);
  };

  const fetchMovementsInPeriod = async () => {
    const from = periodFrom ? toIsoStartOfDay(periodFrom) : undefined;
    const to = periodTo ? toIsoEndOfDay(periodTo) : undefined;
    const res = await operationsApi.getMovements({
      from,
      to,
      page: 0,
      size: 2000,
    });
    return res.content ?? [];
  };

  const handleExportCsvMovements = async () => {
    setLoading(true);
    clearFeedback();
    try {
      const movements = await fetchMovementsInPeriod();
      const headers = ['Container', 'Type', 'Status', 'From', 'To', 'Vessel', 'Completed'];
      const rows = movements.map((m) => [
        m.containerNumber ?? '',
        m.movementType ?? '',
        m.status ?? '',
        m.fromSlotCode ?? '',
        m.toSlotCode ?? '',
        m.vesselName ?? '',
        m.completedAt ? new Date(m.completedAt).toISOString() : '',
      ]);
      const csv = [
        headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(','),
        ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
      ].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `my-movements-${periodFrom || 'all'}-${periodTo || 'all'}-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
      setSuccess('Client movements export completed.');
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePdf = async () => {
    setLoading(true);
    clearFeedback();
    try {
      const from = periodFrom ? toIsoStartOfDay(periodFrom) : undefined;
      const to = periodTo ? toIsoEndOfDay(periodTo) : undefined;
      const days = periodFrom && periodTo
        ? Math.max(1, Math.ceil((new Date(periodTo).getTime() - new Date(periodFrom).getTime()) / (24 * 60 * 60 * 1000)))
        : 30;

      const movementsRes = await operationsApi.getMovements({ from, to, page: 0, size: 500 });
      const kpis = await analyticsApi.getDashboard(days).catch(() => null);
      buildReportPdf(
        periodFrom,
        periodTo,
        'CLIENT',
        kpis,
        movementsRes.content ?? [],
        0,
        0,
        null,
        null
      );
      setSuccess('Client PDF report generated.');
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeader title="My Reports" subtitle="Client-scoped exports for your own containers and movements." />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
          Report period
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', mb: 3 }}>
          <TextField
            label="From"
            type="date"
            size="small"
            value={periodFrom}
            onChange={(e) => setPeriodFrom(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 160 }}
          />
          <TextField
            label="To"
            type="date"
            size="small"
            value={periodTo}
            onChange={(e) => setPeriodTo(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 160 }}
          />
        </Box>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button variant="outlined" onClick={handleExportCsvMovements} disabled={loading}>
            Export CSV (My movements)
          </Button>
          <Button variant="contained" onClick={handleGeneratePdf} disabled={loading}>
            Generate PDF (My report)
          </Button>
        </Box>
      </Paper>
    </>
  );
}
