import {
  Alert,
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader';
import { useAuth } from '../context/AuthContext';
import {
  operationsApi,
  getApiErrorMessage,
  type ContainerTrackingResponse,
  type MovementListItemDto,
  type MovementsPageResponse,
} from '../api/client';

const MOVEMENT_TYPES = ['', 'GATE_IN', 'GATE_OUT', 'LOAD', 'DISCHARGE', 'RELOCATE'];

function toIsoStartOfDay(dateStr: string): string {
  if (!dateStr) return '';
  return `${dateStr}T00:00:00.000Z`;
}
function toIsoEndOfDay(dateStr: string): string {
  if (!dateStr) return '';
  return `${dateStr}T23:59:59.999Z`;
}

export function MovementHistoryPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const role = (user?.role ?? '').toUpperCase();
  const isClient = role === 'CLIENT';
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<ContainerTrackingResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [allFrom, setAllFrom] = useState('');
  const [allTo, setAllTo] = useState('');
  const [allType, setAllType] = useState('');
  const [allPage, setAllPage] = useState(0);
  const [allPageSize, setAllPageSize] = useState(25);
  const [allData, setAllData] = useState<MovementsPageResponse | null>(null);
  const [allLoading, setAllLoading] = useState(false);
  const [allError, setAllError] = useState<string | null>(null);

  const fetchAll = useCallback(() => {
    setAllError(null);
    setAllLoading(true);
    const params: { from?: string; to?: string; type?: string; page: number; size: number } = {
      page: allPage,
      size: allPageSize,
    };
    if (allFrom) params.from = toIsoStartOfDay(allFrom);
    if (allTo) params.to = toIsoEndOfDay(allTo);
    if (allType) params.type = allType;
    operationsApi
      .getMovements(params)
      .then(setAllData)
      .catch((e) => setAllError(getApiErrorMessage(e)))
      .finally(() => setAllLoading(false));
  }, [allPage, allPageSize, allFrom, allTo, allType]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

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

  const handleExportCsv = () => {
    if (!allData?.content?.length) return;
    const headers = ['Container', 'Type', 'Status', 'From', 'To', 'Vessel', 'Completed'];
    const rows = allData.content.map((m: MovementListItemDto) => [
      m.containerNumber ?? '',
      m.movementType ?? '',
      m.status ?? '',
      m.fromSlotCode ?? '',
      m.toSlotCode ?? '',
      m.vesselName ?? '',
      m.completedAt ? new Date(m.completedAt).toISOString() : '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `movements-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const formatDate = (s?: string) =>
    s ? new Date(s).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '—';

  return (
    <>
      <PageHeader
        title={t('movements.title')}
        subtitle={t('movements.subtitle')}
      />
      {isClient && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {t('movements.clientScopedInfo')}
        </Alert>
      )}
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
          {t('movements.searchByContainer')}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <TextField
            size="small"
            placeholder={t('containers.containerNumber')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            sx={{ flex: 1, maxWidth: 320, '& .MuiOutlinedInput-root': { fontFamily: 'monospace' } }}
          />
          <Button variant="contained" onClick={handleSearch} disabled={loading}>
            {loading ? t('movements.loading') : t('common.search')}
          </Button>
        </Box>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {result && (
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1, fontFamily: 'monospace' }}>
              {result.containerNumber} — {result.status}
              {result.owner && ` · Client: ${result.owner}`}
              {result.currentSlotCode && ` · Slot ${result.currentSlotCode}`}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Received: {formatDate(result.receivedAt)} — Gated out: {formatDate(result.gatedOutAt)}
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
                      <TableCell colSpan={5}>{t('containers.noMovements')}</TableCell>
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

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
          {t('movements.allMovements')}
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', mb: 2 }}>
          <TextField
            size="small"
            label={t('movements.fromDate')}
            type="date"
            value={allFrom}
            onChange={(e) => setAllFrom(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 140 }}
          />
          <TextField
            size="small"
            label={t('movements.toDate')}
            type="date"
            value={allTo}
            onChange={(e) => setAllTo(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 140 }}
          />
          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>{t('movements.type')}</InputLabel>
            <Select
              value={allType}
              label={t('movements.type')}
              onChange={(e) => { setAllType(e.target.value); setAllPage(0); }}
            >
              <MenuItem value="">{t('movements.allTypes')}</MenuItem>
              {MOVEMENT_TYPES.filter(Boolean).map((movType) => (
                <MenuItem key={movType} value={movType}>{movType}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button variant="outlined" onClick={() => { setAllPage(0); fetchAll(); }}>
            {t('common.applyFilters')}
          </Button>
          <Button variant="outlined" onClick={handleExportCsv} disabled={!allData?.content?.length}>
            {t('movements.exportCsv')}
          </Button>
        </Box>
        {allError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {allError}
          </Alert>
        )}
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>{t('movements.container')}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{t('movements.type')}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{t('containers.status')}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{t('containers.from')}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{t('containers.to')}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{t('operations.vessel')}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{t('containers.completed')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {allLoading ? (
                <TableRow>
                  <TableCell colSpan={7}>{t('movements.loading')}</TableCell>
                </TableRow>
              ) : !allData?.content?.length ? (
                <TableRow>
                  <TableCell colSpan={7}>{t('movements.noResults')}</TableCell>
                </TableRow>
              ) : (
                allData.content.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell sx={{ fontFamily: 'monospace' }}>{m.containerNumber ?? '—'}</TableCell>
                    <TableCell sx={{ fontFamily: 'monospace' }}>{m.movementType ?? '—'}</TableCell>
                    <TableCell>{m.status ?? '—'}</TableCell>
                    <TableCell>{m.fromSlotCode ?? '—'}</TableCell>
                    <TableCell>{m.toSlotCode ?? '—'}</TableCell>
                    <TableCell>{m.vesselName ?? '—'}</TableCell>
                    <TableCell>{formatDate(m.completedAt)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        {allData && allData.totalElements > 0 && (
          <TablePagination
            component="div"
            count={allData.totalElements}
            page={allPage}
            onPageChange={(_, p) => setAllPage(p)}
            rowsPerPage={allPageSize}
            onRowsPerPageChange={(e) => { setAllPageSize(parseInt(e.target.value, 10)); setAllPage(0); }}
            rowsPerPageOptions={[10, 25, 50, 100]}
            labelRowsPerPage={t('common.rowsPerPage')}
          />
        )}
      </Paper>
    </>
  );
}
