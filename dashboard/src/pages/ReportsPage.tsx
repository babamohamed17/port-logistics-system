import {
  Alert,
  Box,
  Button,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader';
import {
  analyticsApi,
  operationsApi,
  getApiErrorMessage,
  type MovementListItemDto,
} from '../api/client';
import { buildReportPdf } from '../utils/reportPdf';

function toIsoStartOfDay(dateStr: string): string {
  if (!dateStr) return '';
  return `${dateStr}T00:00:00.000Z`;
}
function toIsoEndOfDay(dateStr: string): string {
  if (!dateStr) return '';
  return `${dateStr}T23:59:59.999Z`;
}

function downloadCsv(filename: string, headers: string[], rows: string[][]): void {
  const csv = [
    headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(','),
    ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function ReportsPage() {
  const { t } = useTranslation();
  const [periodFrom, setPeriodFrom] = useState('');
  const [periodTo, setPeriodTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const clearFeedback = () => {
    setError(null);
    setSuccess(null);
  };

  const fetchMovementsInPeriod = async (): Promise<MovementListItemDto[]> => {
    const from = periodFrom ? toIsoStartOfDay(periodFrom) : undefined;
    const to = periodTo ? toIsoEndOfDay(periodTo) : undefined;
    const res = await operationsApi.getMovements({
      from,
      to,
      page: 0,
      size: 2000,
    });
    const all: MovementListItemDto[] = [...(res.content ?? [])];
    for (let p = 1; p < (res.totalPages ?? 1); p++) {
      const next = await operationsApi.getMovements({ from, to, page: p, size: 2000 });
      all.push(...(next.content ?? []));
    }
    return all;
  };

  const handleExportCsvMovements = async () => {
    setLoading(true);
    clearFeedback();
    try {
      const movements = await fetchMovementsInPeriod();
      const headers = ['Conteneur', 'Type', 'Statut', 'De', 'Vers', 'Navire', 'Terminé'];
      const rows = movements.map((m) => [
        m.containerNumber ?? '',
        m.movementType ?? '',
        m.status ?? '',
        m.fromSlotCode ?? '',
        m.toSlotCode ?? '',
        m.vesselName ?? '',
        m.completedAt ? new Date(m.completedAt).toISOString() : '',
      ]);
      downloadCsv(
        `movements-${periodFrom || 'all'}-${periodTo || 'all'}-${new Date().toISOString().slice(0, 10)}.csv`,
        headers,
        rows
      );
      setSuccess(t('reports.successMovements'));
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsvClients = async () => {
    setLoading(true);
    clearFeedback();
    try {
      const clients = await operationsApi.getClients();
      const headers = ['ID', 'Nom', 'Type', 'Contact', 'Statut'];
      const rows = clients.map((c) => [
        String(c.id),
        c.name ?? '',
        c.type ?? '',
        c.contact ?? '',
        c.status ?? '',
      ]);
      downloadCsv(`clients-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
      setSuccess(t('reports.successClients'));
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsvVessels = async () => {
    setLoading(true);
    clearFeedback();
    try {
      const vessels = await operationsApi.getVessels();
      const headers = ['ID', 'Navire', 'IMO', 'Voyage', 'Statut'];
      const rows = vessels.map((v) => [
        String(v.id),
        v.vesselName ?? '',
        v.imoNumber ?? '',
        v.voyageNumber ?? '',
        v.status ?? '',
      ]);
      downloadCsv(`vessels-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
      setSuccess(t('reports.successVessels'));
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

      const [movementsRes, kpis] = await Promise.all([
        operationsApi.getMovements({ from, to, page: 0, size: 500 }),
        analyticsApi.getDashboard(days).catch(() => null),
      ]);

      const movements = movementsRes?.content ?? [];
      buildReportPdf(periodFrom, periodTo, kpis, movements);
      setSuccess(t('reports.successPdf'));
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeader
        title={t('reports.title')}
        subtitle={t('reports.subtitle')}
      />
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
          {t('reports.period')}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', mb: 3 }}>
          <TextField
            label={t('reports.from')}
            type="date"
            size="small"
            value={periodFrom}
            onChange={(e) => setPeriodFrom(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 160 }}
          />
          <TextField
            label={t('reports.to')}
            type="date"
            size="small"
            value={periodTo}
            onChange={(e) => setPeriodTo(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 160 }}
          />
        </Box>

        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>
          {t('reports.exportData')}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 3 }}>
          <Button
            variant="outlined"
            onClick={handleExportCsvMovements}
            disabled={loading}
          >
            {t('reports.exportCsvMovements')}
          </Button>
          <Button
            variant="outlined"
            onClick={handleExportCsvClients}
            disabled={loading}
          >
            {t('reports.exportCsvClients')}
          </Button>
          <Button
            variant="outlined"
            onClick={handleExportCsvVessels}
            disabled={loading}
          >
            {t('reports.exportCsvVessels')}
          </Button>
        </Box>

        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>
          {t('reports.pdfReportSection')}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            onClick={handleGeneratePdf}
            disabled={loading}
          >
            {t('reports.generatePdf')}
          </Button>
        </Box>
      </Paper>
    </>
  );
}
