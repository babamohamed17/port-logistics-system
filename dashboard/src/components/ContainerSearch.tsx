import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  MenuItem,
  Paper,
  Popover,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { type MouseEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  operationsApi,
  getApiErrorMessage,
  type ContainerTrackingResponse,
  type UpdateContainerRequest,
  type ClientResponse,
} from '../api/client';

export function ContainerSearch() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<ContainerTrackingResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<UpdateContainerRequest>({});
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [etaPopoverAnchor, setEtaPopoverAnchor] = useState<HTMLElement | null>(null);

  useEffect(() => {
    operationsApi.getClients().then(setClients).catch(() => setClients([]));
  }, []);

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

  const openEdit = () => {
    if (!result) return;
    setEditForm({
      type: result.type ?? '',
      size: result.size ?? '',
      owner: result.owner ?? '',
      clientId: result.clientId ?? 0,
    });
    setEditError(null);
    setEditOpen(true);
  };

  const handleEditSubmit = () => {
    if (!result?.containerNumber) return;
    setEditLoading(true);
    setEditError(null);
    const payload: UpdateContainerRequest = {
      type: editForm.type || undefined,
      size: editForm.size || undefined,
      owner: editForm.owner || undefined,
      clientId: editForm.clientId !== undefined ? editForm.clientId : undefined,
    };
    operationsApi
      .updateContainer(result.containerNumber, payload)
      .then((updated) => {
        setResult(updated);
        setEditOpen(false);
      })
      .catch((e) => setEditError(getApiErrorMessage(e)))
      .finally(() => setEditLoading(false));
  };

  const handleDeleteConfirm = () => {
    if (!result?.containerNumber) return;
    setDeleteLoading(true);
    setDeleteError(null);
    operationsApi
      .deleteContainer(result.containerNumber)
      .then(() => {
        setResult(null);
        setQuery('');
        setDeleteConfirmOpen(false);
      })
      .catch((e) => setDeleteError(getApiErrorMessage(e)))
      .finally(() => setDeleteLoading(false));
  };

  const formatDate = (s?: string) =>
    s ? new Date(s).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '—';

  const openEtaPopover = (event: MouseEvent<HTMLElement>) => {
    setEtaPopoverAnchor(event.currentTarget);
  };

  const closeEtaPopover = () => {
    setEtaPopoverAnchor(null);
  };

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom sx={{ letterSpacing: '0.05em' }}>
        {t('containers.tracking')}
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <TextField
          size="small"
          placeholder={t('containers.containerNumber')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          sx={{ flex: 1, '& .MuiOutlinedInput-root': { fontFamily: 'monospace' } }}
        />
        <Button variant="contained" onClick={handleSearch} disabled={loading}>
          {loading ? t('containers.searching') : t('common.search')}
        </Button>
      </Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {result && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 1 }}>
            <Typography variant="subtitle2" color="text.secondary">
              {result.containerNumber} · {result.size} ft · {result.type} ·{' '}
              <Typography component="span" color="primary.main" sx={{ fontFamily: 'monospace' }}>
                {result.status}
              </Typography>
              {(result.clientName || result.owner) && ` · Client: ${result.clientName || result.owner}`}
              {result.currentSlotCode && ` · Slot ${result.currentSlotCode}`}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Chip
                size="small"
                color={(result.lastEtaPredictedAt || result.lastEtaPredictedHours != null) ? 'success' : 'default'}
                variant={(result.lastEtaPredictedAt || result.lastEtaPredictedHours != null) ? 'filled' : 'outlined'}
                label={(result.lastEtaPredictedAt || result.lastEtaPredictedHours != null)
                  ? t('containers.etaSynced')
                  : t('containers.etaUnavailable')}
                onClick={openEtaPopover}
                clickable
              />
              <Button size="small" variant="outlined" onClick={openEdit}>
                {t('common.edit')}
              </Button>
              <Button size="small" variant="outlined" color="error" onClick={() => { setDeleteError(null); setDeleteConfirmOpen(true); }}>
                {t('common.delete')}
              </Button>
            </Box>
          </Box>
          <Typography variant="caption" color="text.secondary" display="block">
            {t('containers.received')}: {formatDate(result.receivedAt)} — {t('containers.gatedOut')}: {formatDate(result.gatedOutAt)}
          </Typography>
          {(result.lastEtaPredictedHours != null || result.lastEtaConfidenceScore != null) && (
            <Typography variant="caption" color="text.secondary" display="block">
              {t('containers.lastEta')}: {result.lastEtaPredictedHours != null ? `${result.lastEtaPredictedHours.toFixed(2)} h` : '—'} ·{' '}
              {t('containers.lastEtaConfidence')}: {result.lastEtaConfidenceScore != null ? result.lastEtaConfidenceScore.toFixed(4) : '—'} (0-1) ·{' '}
              {t('containers.lastEtaAt')}: {formatDate(result.lastEtaPredictedAt)}
            </Typography>
          )}
          <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
            {t('containers.recentMovements')}
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('containers.movementType')}</TableCell>
                  <TableCell>{t('containers.status')}</TableCell>
                  <TableCell>{t('containers.from')}</TableCell>
                  <TableCell>{t('containers.to')}</TableCell>
                  <TableCell>{t('containers.completed')}</TableCell>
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

      <Dialog open={editOpen} onClose={() => !editLoading && setEditOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{t('containers.editContainer')}</DialogTitle>
        <DialogContent>
          {editError && <Alert severity="error" sx={{ mb: 1 }}>{editError}</Alert>}
          <TextField
            margin="dense"
            label={t('containers.type')}
            value={editForm.type ?? ''}
            onChange={(e) => setEditForm((p) => ({ ...p, type: e.target.value }))}
            size="small"
            select
            SelectProps={{ native: true }}
            fullWidth
          >
            <option value="DRY">DRY</option>
            <option value="REEFER">REEFER</option>
            <option value="TANK">TANK</option>
          </TextField>
          <TextField
            margin="dense"
            label={t('containers.size')}
            value={editForm.size ?? ''}
            onChange={(e) => setEditForm((p) => ({ ...p, size: e.target.value }))}
            size="small"
            select
            SelectProps={{ native: true }}
            fullWidth
          >
            <option value="20">20</option>
            <option value="40">40</option>
          </TextField>
          <TextField
            margin="dense"
            label={t('containers.client')}
            value={editForm.clientId === undefined || editForm.clientId === 0 ? '' : editForm.clientId}
            onChange={(e) => setEditForm((p) => ({ ...p, clientId: e.target.value === '' ? 0 : Number(e.target.value) }))}
            size="small"
            fullWidth
            select
            SelectProps={{ displayEmpty: true }}
          >
            <MenuItem value="">{t('containers.noClient')}</MenuItem>
            {clients.map((c) => (
              <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
            ))}
          </TextField>
          <TextField
            margin="dense"
            label={t('containers.ownerFreeText')}
            value={editForm.owner ?? ''}
            onChange={(e) => setEditForm((p) => ({ ...p, owner: e.target.value }))}
            size="small"
            fullWidth
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)} disabled={editLoading}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={handleEditSubmit} disabled={editLoading}>
            {editLoading ? t('containers.saving') : t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteConfirmOpen} onClose={() => !deleteLoading && setDeleteConfirmOpen(false)}>
        <DialogTitle>{t('containers.deleteConfirmTitle')}</DialogTitle>
        <DialogContent>
          {deleteError && <Alert severity="error" sx={{ mb: 1 }}>{deleteError}</Alert>}
          <DialogContentText>
            {t('containers.deleteConfirmText', { number: result?.containerNumber ?? '' })}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)} disabled={deleteLoading}>{t('common.cancel')}</Button>
          <Button variant="contained" color="error" onClick={handleDeleteConfirm} disabled={deleteLoading}>
            {deleteLoading ? t('common.loading') : t('common.delete')}
          </Button>
        </DialogActions>
      </Dialog>
      <Popover
        open={Boolean(etaPopoverAnchor)}
        anchorEl={etaPopoverAnchor}
        onClose={closeEtaPopover}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Box sx={{ p: 2, minWidth: 260 }}>
          <Typography variant="subtitle2" gutterBottom>
            {t('containers.etaDetails')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('containers.lastEta')}: {result?.lastEtaPredictedHours != null ? `${result.lastEtaPredictedHours.toFixed(2)} h` : t('containers.etaUnavailable')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('containers.lastEtaConfidence')}: {result?.lastEtaConfidenceScore != null ? result.lastEtaConfidenceScore.toFixed(4) : '—'} (0-1)
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('containers.lastEtaAt')}: {formatDate(result?.lastEtaPredictedAt)}
          </Typography>
        </Box>
      </Popover>
    </Paper>
  );
}
