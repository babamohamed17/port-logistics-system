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
import { type MouseEvent, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader';
import {
  operationsApi,
  planningApi,
  getApiErrorMessage,
  type VesselListItemResponse,
  type VesselDetailResponse,
  type VesselRequest,
  type VesselScheduleResponse,
} from '../api/client';

const VESSEL_STATUSES = [
  'EXPECTED',
  'ARRIVED',
  'BERTHED',
  'OPERATIONS_IN_PROGRESS',
  'OPERATIONS_COMPLETED',
  'DEPARTED',
];

function toDateLocal(iso?: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toISOString().slice(0, 16);
  } catch {
    return '';
  }
}

function fromDateLocal(s: string): string | undefined {
  if (!s?.trim()) return undefined;
  try {
    return new Date(s).toISOString();
  } catch {
    return undefined;
  }
}

function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
  } catch {
    return '—';
  }
}

export function VesselManagementPage() {
  const { t } = useTranslation();
  const [list, setList] = useState<VesselListItemResponse[]>([]);
  const [vesselEtaMap, setVesselEtaMap] = useState<Record<number, VesselDetailResponse>>({});
  const [scheduleEtaMap, setScheduleEtaMap] = useState<Record<string, VesselScheduleResponse>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [editDetail, setEditDetail] = useState<VesselDetailResponse | null>(null);
  const [form, setForm] = useState<VesselRequest & { etaDate?: string; etdDate?: string }>({
    vesselName: '',
    imoNumber: '',
    voyageNumber: '',
    berthId: '',
    status: 'EXPECTED',
  });
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [etaPopoverAnchor, setEtaPopoverAnchor] = useState<HTMLElement | null>(null);
  const [etaPopoverVesselId, setEtaPopoverVesselId] = useState<number | null>(null);

  const fetchList = useCallback(() => {
    setLoading(true);
    setError(null);
    operationsApi
      .getVessels()
      .then((vessels) => {
        setList(vessels);
        Promise.all(
          vessels.map((v) =>
            operationsApi.getVessel(v.id).then((d) => [v.id, d] as const).catch(() => null)
          )
        ).then((pairs) => {
          const next: Record<number, VesselDetailResponse> = {};
          pairs.forEach((p) => {
            if (p) next[p[0]] = p[1];
          });
          setVesselEtaMap(next);
        });
        planningApi
          .getVesselSchedules()
          .then((schedules) => {
            const byVoyage: Record<string, VesselScheduleResponse> = {};
            schedules.forEach((s) => {
              const key = `${(s.imoNumber ?? '').trim().toUpperCase()}|${(s.voyageNumber ?? '').trim().toUpperCase()}`;
              if (s.etaPredictedHours != null) {
                byVoyage[key] = s;
              }
            });
            setScheduleEtaMap(byVoyage);
          })
          .catch(() => setScheduleEtaMap({}));
      })
      .catch((e) => setError(getApiErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const openAdd = () => {
    setForm({
      vesselName: '',
      imoNumber: '',
      voyageNumber: '',
      berthId: '',
      status: 'EXPECTED',
    });
    setSaveError(null);
    setAddOpen(true);
  };

  const openEdit = (id: number) => {
    setEditId(id);
    setEditDetail(null);
    setSaveError(null);
    operationsApi
      .getVessel(id)
      .then((d) => {
        setEditDetail(d);
        setForm({
          vesselName: d.vesselName ?? '',
          imoNumber: d.imoNumber ?? '',
          voyageNumber: d.voyageNumber ?? '',
          berthId: d.berthId ?? '',
          eta: d.eta,
          etd: d.etd,
          status: d.status ?? 'EXPECTED',
          etaDate: toDateLocal(d.eta),
          etdDate: toDateLocal(d.etd),
        });
      })
      .catch((e) => setSaveError(getApiErrorMessage(e)));
  };

  const closeEdit = () => {
    setEditId(null);
    setEditDetail(null);
  };

  const handleCreate = () => {
    if (!form.vesselName?.trim() || !form.imoNumber?.trim() || !form.voyageNumber?.trim()) return;
    setSaveLoading(true);
    setSaveError(null);
    const body: VesselRequest = {
      vesselName: form.vesselName.trim(),
      imoNumber: form.imoNumber.trim(),
      voyageNumber: form.voyageNumber.trim(),
      berthId: form.berthId?.trim() || undefined,
      eta: fromDateLocal(form.etaDate ?? ''),
      etd: fromDateLocal(form.etdDate ?? ''),
    };
    operationsApi
      .createVessel(body)
      .then(() => {
        setAddOpen(false);
        fetchList();
      })
      .catch((e) => setSaveError(getApiErrorMessage(e)))
      .finally(() => setSaveLoading(false));
  };

  const handleUpdate = () => {
    if (editId == null || !form.vesselName?.trim() || !form.imoNumber?.trim() || !form.voyageNumber?.trim()) return;
    setSaveLoading(true);
    setSaveError(null);
    const body: VesselRequest = {
      vesselName: form.vesselName.trim(),
      imoNumber: form.imoNumber.trim(),
      voyageNumber: form.voyageNumber.trim(),
      berthId: form.berthId?.trim() || undefined,
      eta: fromDateLocal(form.etaDate ?? ''),
      etd: fromDateLocal(form.etdDate ?? ''),
      status: form.status,
    };
    operationsApi
      .updateVessel(editId, body)
      .then(() => {
        closeEdit();
        fetchList();
      })
      .catch((e) => setSaveError(getApiErrorMessage(e)))
      .finally(() => setSaveLoading(false));
  };

  const handleDeleteConfirm = () => {
    if (deleteId == null) return;
    setDeleteLoading(true);
    setDeleteError(null);
    operationsApi
      .deleteVessel(deleteId)
      .then(() => {
        setDeleteId(null);
        fetchList();
      })
      .catch((e) => setDeleteError(getApiErrorMessage(e)))
      .finally(() => setDeleteLoading(false));
  };

  const openEtaPopover = (event: MouseEvent<HTMLElement>, vesselId: number) => {
    setEtaPopoverAnchor(event.currentTarget);
    setEtaPopoverVesselId(vesselId);
  };

  const closeEtaPopover = () => {
    setEtaPopoverAnchor(null);
    setEtaPopoverVesselId(null);
  };

  const etaDetail = etaPopoverVesselId != null ? vesselEtaMap[etaPopoverVesselId] : undefined;

  const scheduleEtaFor = (imo?: string, voyage?: string): VesselScheduleResponse | undefined => {
    const key = `${(imo ?? '').trim().toUpperCase()}|${(voyage ?? '').trim().toUpperCase()}`;
    return scheduleEtaMap[key];
  };

  const effectiveEta = (v: VesselListItemResponse) => {
    const ops = vesselEtaMap[v.id];
    const schedule = scheduleEtaFor(v.imoNumber, v.voyageNumber);
    if (schedule?.etaPredictedHours != null) {
      return {
        etaHours: schedule.etaPredictedHours,
        confidence: schedule.etaConfidenceScore,
        predictedAt: schedule.etaPredictedAt,
        source: schedule.etaSource ?? 'SCHEDULE_TRIGGER',
      };
    }
    return {
      etaHours: ops?.lastEtaPredictedHours,
      confidence: ops?.lastEtaConfidenceScore,
      predictedAt: ops?.lastEtaPredictedAt,
      source: ops?.lastEtaSource,
    };
  };

  const formFields = (
    <>
      <TextField
        margin="dense"
        label={t('vessels.vesselName')}
        value={form.vesselName}
        onChange={(e) => setForm((p) => ({ ...p, vesselName: e.target.value }))}
        required
        fullWidth
        size="small"
      />
      <TextField
        margin="dense"
        label={t('vessels.imoNumber')}
        value={form.imoNumber}
        onChange={(e) => setForm((p) => ({ ...p, imoNumber: e.target.value }))}
        required
        fullWidth
        size="small"
      />
      <TextField
        margin="dense"
        label={t('vessels.voyageNumber')}
        value={form.voyageNumber}
        onChange={(e) => setForm((p) => ({ ...p, voyageNumber: e.target.value }))}
        required
        fullWidth
        size="small"
      />
      <TextField
        margin="dense"
        label={t('vessels.berthId')}
        value={form.berthId ?? ''}
        onChange={(e) => setForm((p) => ({ ...p, berthId: e.target.value }))}
        fullWidth
        size="small"
      />
      <TextField
        margin="dense"
        label={t('vessels.eta')}
        type="datetime-local"
        value={form.etaDate ?? ''}
        onChange={(e) => setForm((p) => ({ ...p, etaDate: e.target.value }))}
        fullWidth
        size="small"
        InputLabelProps={{ shrink: true }}
      />
      <TextField
        margin="dense"
        label={t('vessels.etd')}
        type="datetime-local"
        value={form.etdDate ?? ''}
        onChange={(e) => setForm((p) => ({ ...p, etdDate: e.target.value }))}
        fullWidth
        size="small"
        InputLabelProps={{ shrink: true }}
      />
      {editId != null && (
        <TextField
          margin="dense"
          label={t('clients.status')}
          value={form.status ?? 'EXPECTED'}
          onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
          select
          SelectProps={{ native: true }}
          fullWidth
          size="small"
        >
          {VESSEL_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </TextField>
      )}
    </>
  );

  return (
    <>
      <PageHeader
        title={t('vessels.managementTitle')}
        subtitle={t('vessels.managementSubtitle')}
      />
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            {t('vessels.managementTitle')}
          </Typography>
          <Button variant="contained" onClick={openAdd}>
            {t('vessels.addVessel')}
          </Button>
        </Box>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {loading ? (
          <Typography color="text.secondary">{t('common.loading')}</Typography>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>{t('vessels.vesselName')}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{t('vessels.imoNumber')}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{t('vessels.voyage')}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{t('vessels.etaSync')}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{t('clients.status')}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }} align="right">{t('common.actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {list.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6}>{t('vessels.noVessels')}</TableCell>
                  </TableRow>
                ) : (
                  list.map((v) => (
                    <TableRow key={v.id}>
                      {(() => {
                        const eta = effectiveEta(v);
                        const hasEta = eta.etaHours != null || !!eta.predictedAt;
                        return (
                          <>
                      <TableCell>{v.vesselName}</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace' }}>{v.imoNumber}</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace' }}>{v.voyageNumber}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          color={hasEta ? 'success' : 'default'}
                          variant={hasEta ? 'filled' : 'outlined'}
                          label={hasEta
                            ? t('vessels.etaSynced')
                            : t('vessels.etaUnavailable')}
                          onClick={(event) => openEtaPopover(event, v.id)}
                          clickable
                        />
                      </TableCell>
                      <TableCell>{v.status}</TableCell>
                      <TableCell align="right">
                        <Button size="small" onClick={() => openEdit(v.id)}>{t('common.edit')}</Button>
                        <Button size="small" color="error" onClick={() => { setDeleteError(null); setDeleteId(v.id); }}>
                          {t('common.delete')}
                        </Button>
                      </TableCell>
                          </>
                        );
                      })()}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <Dialog open={addOpen} onClose={() => !saveLoading && setAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{t('vessels.addVessel')}</DialogTitle>
        <DialogContent>
          {saveError && <Alert severity="error" sx={{ mb: 1 }}>{saveError}</Alert>}
          {formFields}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddOpen(false)} disabled={saveLoading}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={handleCreate} disabled={saveLoading || !form.vesselName?.trim() || !form.imoNumber?.trim() || !form.voyageNumber?.trim()}>
            {saveLoading ? t('common.loading') : t('common.add')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={editId != null} onClose={closeEdit} maxWidth="sm" fullWidth>
        <DialogTitle>{t('common.edit')} {t('vessels.managementTitle').toLowerCase()}</DialogTitle>
        <DialogContent>
          {saveError && <Alert severity="error" sx={{ mb: 1 }}>{saveError}</Alert>}
          {editDetail == null ? (
            <Typography color="text.secondary">{t('common.loading')}</Typography>
          ) : (
            <>
              {formFields}
              {(() => {
                const schedule = scheduleEtaFor(editDetail.imoNumber, editDetail.voyageNumber);
                const etaHours = schedule?.etaPredictedHours ?? editDetail.lastEtaPredictedHours;
                const confidence = schedule?.etaConfidenceScore ?? editDetail.lastEtaConfidenceScore;
                const predictedAt = schedule?.etaPredictedAt ?? editDetail.lastEtaPredictedAt;
                const source = schedule?.etaSource ?? editDetail.lastEtaSource;
                return (etaHours != null || confidence != null) && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {t('vessels.lastEta')}: {etaHours != null ? `${etaHours.toFixed(2)} h` : '—'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {t('vessels.lastEtaConfidence')}: {confidence != null ? confidence.toFixed(4) : '—'} (0-1)
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {t('vessels.lastEtaAt')}: {formatDateTime(predictedAt)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Source: {source ?? '—'}
                  </Typography>
                </Box>
                );
              })()}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeEdit} disabled={saveLoading}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={handleUpdate} disabled={saveLoading || !form.vesselName?.trim() || !form.imoNumber?.trim() || !form.voyageNumber?.trim()}>
            {saveLoading ? t('common.loading') : t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteId != null} onClose={() => !deleteLoading && setDeleteId(null)}>
        <DialogTitle>{t('common.delete')} {t('vessels.managementTitle').toLowerCase()}?</DialogTitle>
        <DialogContent>
          {deleteError && <Alert severity="error" sx={{ mb: 1 }}>{deleteError}</Alert>}
          <DialogContentText>
            {t('vessels.deleteConfirm')}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteId(null)} disabled={deleteLoading}>{t('common.cancel')}</Button>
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
            {t('vessels.etaDetails')}
          </Typography>
          {(() => {
            const vessel = list.find((v) => v.id === etaPopoverVesselId);
            const schedule = vessel ? scheduleEtaFor(vessel.imoNumber, vessel.voyageNumber) : undefined;
            const etaHours = schedule?.etaPredictedHours ?? etaDetail?.lastEtaPredictedHours;
            const confidence = schedule?.etaConfidenceScore ?? etaDetail?.lastEtaConfidenceScore;
            const predictedAt = schedule?.etaPredictedAt ?? etaDetail?.lastEtaPredictedAt;
            const source = schedule?.etaSource ?? etaDetail?.lastEtaSource;
            return (
              <>
                <Typography variant="body2" color="text.secondary">
                  {t('vessels.lastEta')}: {etaHours != null ? `${etaHours.toFixed(2)} h` : t('vessels.etaUnavailable')}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {t('vessels.lastEtaConfidence')}: {confidence != null ? confidence.toFixed(4) : '—'} (0-1)
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {t('vessels.lastEtaAt')}: {formatDateTime(predictedAt)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Source: {source ?? '—'}
                </Typography>
              </>
            );
          })()}
        </Box>
      </Popover>
    </>
  );
}
