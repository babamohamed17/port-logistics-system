import {
  Alert,
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Line, LineChart, CartesianGrid, Tooltip, XAxis, YAxis, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { PageHeader } from '../components/layout/PageHeader';
import {
  analyticsApi,
  operationsApi,
  getApiErrorMessage,
  type MovementListItemDto,
  type DailyThroughputKpi,
} from '../api/client';
import { buildReportPdf } from '../utils/reportPdf';
import { useAuth } from '../context/AuthContext';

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
  const { user } = useAuth();
  const [periodFrom, setPeriodFrom] = useState('');
  const [periodTo, setPeriodTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [dailyThroughput, setDailyThroughput] = useState<DailyThroughputKpi[]>([]);
  const [comparisonMode, setComparisonMode] = useState<'STACKED' | 'GROUPED'>('STACKED');
  const chartRef = useRef<HTMLDivElement | null>(null);
  const comparisonChartRef = useRef<HTMLDivElement | null>(null);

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

  const sumTeu = (rows: DailyThroughputKpi[]) => rows.reduce((acc, x) => acc + (x.teuIn ?? 0) + (x.teuOut ?? 0), 0);
  const now = new Date();
  const currentWeekStart = useMemo(() => {
    const d = new Date(now);
    const day = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - day);
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const previousWeekStart = useMemo(() => new Date(currentWeekStart.getTime() - 7 * 24 * 60 * 60 * 1000), [currentWeekStart]);
  const currentMonthStart = useMemo(() => new Date(now.getFullYear(), now.getMonth(), 1), []);
  const previousMonthStart = useMemo(() => new Date(now.getFullYear(), now.getMonth() - 1, 1), []);
  const previousMonthEnd = useMemo(() => new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999), []);

  const parseDate = (s: string) => new Date(`${s}T00:00:00`);
  const weeklyCurrent = useMemo(
    () => sumTeu(dailyThroughput.filter((d) => {
      const x = parseDate(d.date);
      return x >= currentWeekStart && x < new Date(currentWeekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
    })),
    [dailyThroughput, currentWeekStart]
  );
  const weeklyPrevious = useMemo(
    () => sumTeu(dailyThroughput.filter((d) => {
      const x = parseDate(d.date);
      return x >= previousWeekStart && x < currentWeekStart;
    })),
    [dailyThroughput, previousWeekStart, currentWeekStart]
  );
  const monthlyCurrent = useMemo(
    () => sumTeu(dailyThroughput.filter((d) => {
      const x = parseDate(d.date);
      return x >= currentMonthStart;
    })),
    [dailyThroughput, currentMonthStart]
  );
  const monthlyPrevious = useMemo(
    () => sumTeu(dailyThroughput.filter((d) => {
      const x = parseDate(d.date);
      return x >= previousMonthStart && x <= previousMonthEnd;
    })),
    [dailyThroughput, previousMonthStart, previousMonthEnd]
  );
  const pctDelta = (cur: number, prev: number) => (prev <= 0 ? null : ((cur - prev) / prev) * 100);
  const weekVsLastWeek = useMemo(() => pctDelta(weeklyCurrent, weeklyPrevious), [weeklyCurrent, weeklyPrevious]);
  const monthVsLastMonth = useMemo(() => pctDelta(monthlyCurrent, monthlyPrevious), [monthlyCurrent, monthlyPrevious]);

  const loadThroughput = async (): Promise<DailyThroughputKpi[]> => {
    try {
      const data = await analyticsApi.getDailyThroughput(70);
      setDailyThroughput(data);
      return data;
    } catch {
      setDailyThroughput([]);
      return [];
    }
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

      const movementsRes = await operationsApi.getMovements({ from, to, page: 0, size: 500 });
      const kpis = await analyticsApi.getDashboard(days).catch(() => null);
      const throughputData = await loadThroughput();
      const sum = (rows: DailyThroughputKpi[]) => rows.reduce((acc, x) => acc + (x.teuIn ?? 0) + (x.teuOut ?? 0), 0);
      const curWeek = sum(throughputData.filter((d) => {
        const x = parseDate(d.date);
        return x >= currentWeekStart && x < new Date(currentWeekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
      }));
      const prevWeek = sum(throughputData.filter((d) => {
        const x = parseDate(d.date);
        return x >= previousWeekStart && x < currentWeekStart;
      }));
      const curMonth = sum(throughputData.filter((d) => {
        const x = parseDate(d.date);
        return x >= currentMonthStart;
      }));
      const prevMonth = sum(throughputData.filter((d) => {
        const x = parseDate(d.date);
        return x >= previousMonthStart && x <= previousMonthEnd;
      }));
      const localWeekVsLastWeek = pctDelta(curWeek, prevWeek);
      const localMonthVsLastMonth = pctDelta(curMonth, prevMonth);

      const throughputImg = chartRef.current
        ? await html2canvas(chartRef.current, { backgroundColor: '#ffffff', scale: 2 }).then((c) => c.toDataURL('image/png'))
        : undefined;
      const comparisonImg = comparisonChartRef.current
        ? await html2canvas(comparisonChartRef.current, { backgroundColor: '#ffffff', scale: 2 }).then((c) => c.toDataURL('image/png'))
        : undefined;

      const movements = movementsRes?.content ?? [];
      buildReportPdf(
        periodFrom,
        periodTo,
        (user?.role ?? '').toUpperCase(),
        kpis,
        movements,
        curWeek,
        curMonth,
        localWeekVsLastWeek,
        localMonthVsLastMonth,
        throughputImg,
        comparisonImg
      );
      setSuccess(t('reports.successPdf'));
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const exportChartCsv = () => {
    const headers = ['Date', 'TEU In', 'TEU Out', 'Total'];
    const rows = dailyThroughput.map((d) => [d.date, String(d.teuIn), String(d.teuOut), String((d.teuIn ?? 0) + (d.teuOut ?? 0))]);
    downloadCsv(`throughput-chart-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    setSuccess('Throughput chart CSV exported.');
  };

  const captureChartPng = async (): Promise<string> => {
    if (!chartRef.current) throw new Error('Chart not ready');
    const canvas = await html2canvas(chartRef.current, { backgroundColor: '#ffffff', scale: 2 });
    return canvas.toDataURL('image/png');
  };

  const exportChartPng = async () => {
    try {
      const url = await captureChartPng();
      const a = document.createElement('a');
      a.href = url;
      a.download = `throughput-chart-${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
      setSuccess('Throughput chart PNG exported.');
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  const exportChartPdf = async () => {
    try {
      const img = await captureChartPng();
      const doc = new jsPDF('landscape');
      doc.setFontSize(14);
      doc.text('Port Logistics - Throughput Chart', 14, 14);
      doc.addImage(img, 'PNG', 14, 20, 260, 140);
      doc.save(`throughput-chart-${new Date().toISOString().slice(0, 10)}.pdf`);
      setSuccess('Throughput chart PDF exported.');
    } catch (e) {
      setError(getApiErrorMessage(e));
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

      <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Aggregates & Comparative Analytics</Typography>
        <Button variant="outlined" onClick={loadThroughput} sx={{ mb: 2 }}>Refresh Aggregates</Button>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 2 }}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">This week (TEU total)</Typography>
            <Typography variant="h5">{weeklyCurrent}</Typography>
            <Typography variant="caption">vs last week: {weekVsLastWeek == null ? '—' : `${weekVsLastWeek.toFixed(1)}%`}</Typography>
          </Paper>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">This month (TEU total)</Typography>
            <Typography variant="h5">{monthlyCurrent}</Typography>
            <Typography variant="caption">vs last month: {monthVsLastMonth == null ? '—' : `${monthVsLastMonth.toFixed(1)}%`}</Typography>
          </Paper>
        </Box>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Chart Exports (PNG / CSV / PDF)</Typography>
        <Box ref={chartRef} sx={{ width: '100%', height: 320, mb: 2, bgcolor: 'background.paper' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dailyThroughput}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="teuIn" stroke="#1976d2" name="TEU In" />
              <Line type="monotone" dataKey="teuOut" stroke="#ff9800" name="TEU Out" />
            </LineChart>
          </ResponsiveContainer>
        </Box>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button variant="outlined" onClick={exportChartPng}>Export Chart PNG</Button>
          <Button variant="outlined" onClick={exportChartCsv}>Export Chart CSV</Button>
          <Button variant="contained" onClick={exportChartPdf}>Export Chart PDF</Button>
        </Box>

        <Box sx={{ mt: 4, mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          <Typography variant="h6">Weekly / Monthly Comparison</Typography>
          <FormControl size="small" sx={{ minWidth: 220 }}>
            <InputLabel id="comparison-mode-label">Comparison mode</InputLabel>
            <Select
              labelId="comparison-mode-label"
              value={comparisonMode}
              label="Comparison mode"
              onChange={(e) => setComparisonMode(e.target.value as 'STACKED' | 'GROUPED')}
            >
              <MenuItem value="STACKED">Stacked bars</MenuItem>
              <MenuItem value="GROUPED">Grouped bars</MenuItem>
            </Select>
          </FormControl>
        </Box>
        <Box ref={comparisonChartRef} sx={{ width: '100%', height: 280, bgcolor: 'background.paper' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={[
              { period: 'Week', current: weeklyCurrent, previous: weeklyPrevious },
              { period: 'Month', current: monthlyCurrent, previous: monthlyPrevious },
            ]}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="period" />
              <YAxis />
              <Tooltip />
              <Legend />
              {comparisonMode === 'STACKED' ? (
                <>
                  <Bar dataKey="previous" stackId="a" fill="#90caf9" name="Previous period" />
                  <Bar dataKey="current" stackId="a" fill="#1976d2" name="Current period" />
                </>
              ) : (
                <>
                  <Bar dataKey="previous" fill="#90caf9" name="Previous period" />
                  <Bar dataKey="current" fill="#1976d2" name="Current period" />
                </>
              )}
            </BarChart>
          </ResponsiveContainer>
        </Box>
      </Paper>
    </>
  );
}
