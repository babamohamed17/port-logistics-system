import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  List,
  ListItem,
  ListItemText,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader';
import { VesselScheduleTable } from '../components/VesselScheduleTable';
import { planningApi, getApiErrorMessage } from '../api/client';
import type { VesselScheduleRequest, AssignContainerToScheduleRequest, VesselScheduleResponse } from '../api/client';

function toISOLocal(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function VesselSchedulePage() {
  const { t } = useTranslation();
  const [refreshKey, setRefreshKey] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState<number | null>(null);
  const [deleteOpen, setDeleteOpen] = useState<number | null>(null);
  const [assignOpen, setAssignOpen] = useState<number | null>(null);
  const [createForm, setCreateForm] = useState<VesselScheduleRequest>({
    vesselName: '',
    imoNumber: '',
    voyageNumber: '',
    plannedArrival: toISOLocal(new Date()),
    plannedDeparture: toISOLocal(new Date(Date.now() + 86400000)),
    teuCapacity: 500,
    berthId: '',
    distanceKm: 1200,
    speedKmh: 30,
    weather: 'calm',
    traffic: 'medium',
  });
  const [editForm, setEditForm] = useState<VesselScheduleRequest>({
    vesselName: '',
    imoNumber: '',
    voyageNumber: '',
    plannedArrival: toISOLocal(new Date()),
    plannedDeparture: toISOLocal(new Date(Date.now() + 86400000)),
    teuCapacity: 500,
    berthId: '',
    distanceKm: 1200,
    speedKmh: 30,
    weather: 'calm',
    traffic: 'medium',
  });
  const [assignForm, setAssignForm] = useState<AssignContainerToScheduleRequest & { scheduleId: number }>({
    scheduleId: 0,
    containerNumber: '',
    size: '40',
  });
  const [unassignScheduleId, setUnassignScheduleId] = useState<number | null>(null);
  const [unassignSchedule, setUnassignSchedule] = useState<VesselScheduleResponse | null>(null);
  const [createLoading, setCreateLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [assignLoading, setAssignLoading] = useState(false);
  const [unassignLoading, setUnassignLoading] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [unassignError, setUnassignError] = useState<string | null>(null);

  const handleCreate = () => {
    setCreateError(null);
    setCreateLoading(true);
    planningApi
      .createVesselSchedule({
        vesselName: createForm.vesselName,
        imoNumber: createForm.imoNumber,
        voyageNumber: createForm.voyageNumber,
        plannedArrival: new Date(createForm.plannedArrival).toISOString(),
        plannedDeparture: new Date(createForm.plannedDeparture).toISOString(),
        teuCapacity: createForm.teuCapacity,
        berthId: createForm.berthId || undefined,
        distanceKm: createForm.distanceKm,
        speedKmh: createForm.speedKmh,
        weather: createForm.weather,
        traffic: createForm.traffic,
      })
      .then(() => {
        setCreateOpen(false);
        setRefreshKey((k) => k + 1);
        setCreateForm({
          vesselName: '',
          imoNumber: '',
          voyageNumber: '',
          plannedArrival: toISOLocal(new Date()),
          plannedDeparture: toISOLocal(new Date(Date.now() + 86400000)),
          teuCapacity: 500,
          berthId: '',
          distanceKm: 1200,
          speedKmh: 30,
          weather: 'calm',
          traffic: 'medium',
        });
      })
      .catch((e) => setCreateError(e instanceof Error ? e.message : String(e)))
      .finally(() => setCreateLoading(false));
  };

  const handleAssign = () => {
    if (assignForm.scheduleId === 0 || !assignForm.containerNumber.trim()) return;
    setAssignError(null);
    setAssignLoading(true);
    planningApi
      .assignContainerToSchedule(assignForm.scheduleId, {
        containerNumber: assignForm.containerNumber.trim(),
        size: assignForm.size,
      })
      .then(() => {
        setAssignOpen(null);
        setRefreshKey((k) => k + 1);
        setAssignForm((p) => ({ ...p, containerNumber: '' }));
      })
      .catch((e) => setAssignError(getApiErrorMessage(e)))
      .finally(() => setAssignLoading(false));
  };

  const openAssign = (scheduleId: number) => {
    setAssignForm((p) => ({ ...p, scheduleId, containerNumber: '' }));
    setAssignError(null);
    setAssignOpen(scheduleId);
  };

  const openEdit = (scheduleId: number) => {
    setEditError(null);
    planningApi
      .getVesselSchedule(scheduleId)
      .then((s) => {
        setEditForm({
          vesselName: s.vesselName,
          imoNumber: s.imoNumber,
          voyageNumber: s.voyageNumber,
          plannedArrival: s.plannedArrival,
          plannedDeparture: s.plannedDeparture,
          teuCapacity: s.teuCapacity,
          berthId: s.berthId ?? '',
          distanceKm: s.distanceKm ?? 1200,
          speedKmh: s.speedKmh ?? 30,
          weather: s.weather ?? 'calm',
          traffic: s.traffic ?? 'medium',
        });
        setEditOpen(scheduleId);
      })
      .catch((e) => setEditError(getApiErrorMessage(e)));
  };

  const handleEdit = () => {
    if (editOpen == null) return;
    setEditError(null);
    setEditLoading(true);
    planningApi
      .updateVesselSchedule(editOpen, {
        ...editForm,
        plannedArrival: new Date(editForm.plannedArrival).toISOString(),
        plannedDeparture: new Date(editForm.plannedDeparture).toISOString(),
      })
      .then(() => {
        setEditOpen(null);
        setRefreshKey((k) => k + 1);
      })
      .catch((e) => setEditError(getApiErrorMessage(e)))
      .finally(() => setEditLoading(false));
  };

  const handleDelete = () => {
    if (deleteOpen == null) return;
    setDeleteError(null);
    setDeleteLoading(true);
    planningApi
      .deleteVesselSchedule(deleteOpen)
      .then(() => {
        setDeleteOpen(null);
        setRefreshKey((k) => k + 1);
      })
      .catch((e) => setDeleteError(getApiErrorMessage(e)))
      .finally(() => setDeleteLoading(false));
  };

  useEffect(() => {
    if (unassignScheduleId == null) {
      setUnassignSchedule(null);
      return;
    }
    let cancelled = false;
    planningApi
      .getVesselSchedule(unassignScheduleId)
      .then((s) => !cancelled && setUnassignSchedule(s))
      .catch(() => !cancelled && setUnassignSchedule(null));
    return () => { cancelled = true; };
  }, [unassignScheduleId]);

  const handleUnassign = (scheduleId: number, containerNumber: string) => {
    setUnassignError(null);
    setUnassignLoading(containerNumber);
    planningApi
      .unassignContainer(scheduleId, containerNumber)
      .then(() => {
        setRefreshKey((k) => k + 1);
        if (unassignScheduleId === scheduleId) {
          return planningApi.getVesselSchedule(scheduleId).then(setUnassignSchedule);
        }
      })
      .catch((e) => setUnassignError(getApiErrorMessage(e)))
      .finally(() => setUnassignLoading(null));
  };

  return (
    <>
      <PageHeader
        title={t('vessels.scheduleTitle')}
        subtitle={t('vessels.scheduleSubtitle')}
      />
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
        <Button variant="contained" onClick={() => { setCreateError(null); setCreateOpen(true); }}>
          {t('vessels.createSchedule')}
        </Button>
      </Box>
      <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
        <Typography variant="body2" color="text.secondary" sx={{ p: 2, pt: 0 }}>
          {t('vessels.scheduleSubtitle')}
        </Typography>
        <VesselScheduleTable
          refreshKey={refreshKey}
          onAssign={openAssign}
          onUnassign={setUnassignScheduleId}
          onEdit={openEdit}
          onDelete={setDeleteOpen}
        />
      </Paper>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth PaperProps={{ variant: 'outlined' }}>
        <DialogTitle>{t('vessels.createSchedule')}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              label={t('vessels.vesselName')}
              value={createForm.vesselName}
              onChange={(e) => setCreateForm((p) => ({ ...p, vesselName: e.target.value }))}
              required
              size="small"
              fullWidth
            />
            <TextField
              label={t('vessels.imoNumber')}
              value={createForm.imoNumber}
              onChange={(e) => setCreateForm((p) => ({ ...p, imoNumber: e.target.value }))}
              required
              size="small"
              fullWidth
              placeholder="e.g. 9706892"
            />
            <TextField
              label={t('vessels.voyageNumber')}
              value={createForm.voyageNumber}
              onChange={(e) => setCreateForm((p) => ({ ...p, voyageNumber: e.target.value }))}
              required
              size="small"
              fullWidth
              placeholder="e.g. VOY-2025-001"
            />
            <TextField
              label={t('vessels.plannedArrival')}
              type="datetime-local"
              value={createForm.plannedArrival.slice(0, 16)}
              onChange={(e) => setCreateForm((p) => ({ ...p, plannedArrival: e.target.value ? new Date(e.target.value).toISOString() : p.plannedArrival }))}
              size="small"
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label={t('vessels.plannedDeparture')}
              type="datetime-local"
              value={createForm.plannedDeparture.slice(0, 16)}
              onChange={(e) => setCreateForm((p) => ({ ...p, plannedDeparture: e.target.value ? new Date(e.target.value).toISOString() : p.plannedDeparture }))}
              size="small"
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label={t('vessels.teuCapacity')}
              type="number"
              value={createForm.teuCapacity}
              onChange={(e) => setCreateForm((p) => ({ ...p, teuCapacity: parseInt(e.target.value, 10) || 0 }))}
              size="small"
              fullWidth
              inputProps={{ min: 1 }}
            />
            <TextField
              label={t('vessels.berthId')}
              value={createForm.berthId ?? ''}
              onChange={(e) => setCreateForm((p) => ({ ...p, berthId: e.target.value }))}
              size="small"
              fullWidth
            />
            <TextField
              label={t('dashboard.distanceKm')}
              type="number"
              value={createForm.distanceKm}
              onChange={(e) => setCreateForm((p) => ({ ...p, distanceKm: Number(e.target.value) }))}
              size="small"
              fullWidth
              inputProps={{ min: 1, step: 1 }}
            />
            <TextField
              label={t('dashboard.speedKmh')}
              type="number"
              value={createForm.speedKmh}
              onChange={(e) => setCreateForm((p) => ({ ...p, speedKmh: Number(e.target.value) }))}
              size="small"
              fullWidth
              inputProps={{ min: 1, step: 0.1 }}
            />
            <TextField
              label={t('dashboard.weather')}
              value={createForm.weather}
              onChange={(e) => setCreateForm((p) => ({ ...p, weather: e.target.value }))}
              size="small"
              select
              SelectProps={{ native: true }}
              fullWidth
            >
              <option value="calm">{t('dashboard.weatherCalm')}</option>
              <option value="windy">{t('dashboard.weatherWindy')}</option>
              <option value="storm">{t('dashboard.weatherStorm')}</option>
            </TextField>
            <TextField
              label={t('dashboard.traffic')}
              value={createForm.traffic}
              onChange={(e) => setCreateForm((p) => ({ ...p, traffic: e.target.value }))}
              size="small"
              select
              SelectProps={{ native: true }}
              fullWidth
            >
              <option value="low">{t('dashboard.trafficLow')}</option>
              <option value="medium">{t('dashboard.trafficMedium')}</option>
              <option value="high">{t('dashboard.trafficHigh')}</option>
            </TextField>
            {createError && <Alert severity="error">{createError}</Alert>}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={handleCreate} disabled={createLoading || !createForm.vesselName.trim() || !createForm.imoNumber.trim() || !createForm.voyageNumber.trim()}>
            {createLoading ? t('common.loading') : t('vessels.createSchedule')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={unassignScheduleId !== null} onClose={() => { setUnassignScheduleId(null); setUnassignError(null); }} maxWidth="xs" fullWidth PaperProps={{ variant: 'outlined' }}>
        <DialogTitle>{t('vessels.unassignContainer')}</DialogTitle>
        <DialogContent>
          {unassignSchedule ? (
            <>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                {unassignSchedule.vesselName} – {unassignSchedule.voyageNumber}
              </Typography>
              {unassignSchedule.plannedLoads.length === 0 ? (
                <Typography variant="body2" color="text.secondary">{t('vessels.noSchedules')}</Typography>
              ) : (
                <List dense>
                  {unassignSchedule.plannedLoads.map((load) => (
                    <ListItem
                      key={load.id}
                      secondaryAction={
                        <Button
                          size="small"
                          color="secondary"
                          variant="outlined"
                          onClick={() => handleUnassign(unassignSchedule.id, load.containerNumber)}
                          disabled={unassignLoading === load.containerNumber}
                        >
                          {unassignLoading === load.containerNumber ? '…' : t('vessels.unassign')}
                        </Button>
                      }
                    >
                      <ListItemText primary={load.containerNumber} secondary={`${load.teu} TEU`} />
                    </ListItem>
                  ))}
                </List>
              )}
            </>
          ) : (
            <Typography variant="body2" color="text.secondary">{t('common.loading')}</Typography>
          )}
          {unassignError && <Alert severity="error" sx={{ mt: 2 }}>{unassignError}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setUnassignScheduleId(null); setUnassignError(null); }}>{t('common.close')}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={editOpen !== null} onClose={() => setEditOpen(null)} maxWidth="sm" fullWidth PaperProps={{ variant: 'outlined' }}>
        <DialogTitle>{t('common.edit')} {t('vessels.scheduleTitle').toLowerCase()}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField label={t('vessels.vesselName')} value={editForm.vesselName} onChange={(e) => setEditForm((p) => ({ ...p, vesselName: e.target.value }))} required size="small" fullWidth />
            <TextField label={t('vessels.imoNumber')} value={editForm.imoNumber} onChange={(e) => setEditForm((p) => ({ ...p, imoNumber: e.target.value }))} required size="small" fullWidth />
            <TextField label={t('vessels.voyageNumber')} value={editForm.voyageNumber} onChange={(e) => setEditForm((p) => ({ ...p, voyageNumber: e.target.value }))} required size="small" fullWidth />
            <TextField label={t('vessels.plannedArrival')} type="datetime-local" value={editForm.plannedArrival.slice(0, 16)} onChange={(e) => setEditForm((p) => ({ ...p, plannedArrival: e.target.value ? new Date(e.target.value).toISOString() : p.plannedArrival }))} size="small" fullWidth InputLabelProps={{ shrink: true }} />
            <TextField label={t('vessels.plannedDeparture')} type="datetime-local" value={editForm.plannedDeparture.slice(0, 16)} onChange={(e) => setEditForm((p) => ({ ...p, plannedDeparture: e.target.value ? new Date(e.target.value).toISOString() : p.plannedDeparture }))} size="small" fullWidth InputLabelProps={{ shrink: true }} />
            <TextField label={t('vessels.teuCapacity')} type="number" value={editForm.teuCapacity} onChange={(e) => setEditForm((p) => ({ ...p, teuCapacity: parseInt(e.target.value, 10) || 0 }))} size="small" fullWidth inputProps={{ min: 1 }} />
            <TextField label={t('vessels.berthId')} value={editForm.berthId ?? ''} onChange={(e) => setEditForm((p) => ({ ...p, berthId: e.target.value }))} size="small" fullWidth />
            <TextField label={t('dashboard.distanceKm')} type="number" value={editForm.distanceKm} onChange={(e) => setEditForm((p) => ({ ...p, distanceKm: Number(e.target.value) }))} size="small" fullWidth inputProps={{ min: 1, step: 1 }} />
            <TextField label={t('dashboard.speedKmh')} type="number" value={editForm.speedKmh} onChange={(e) => setEditForm((p) => ({ ...p, speedKmh: Number(e.target.value) }))} size="small" fullWidth inputProps={{ min: 1, step: 0.1 }} />
            <TextField label={t('dashboard.weather')} value={editForm.weather} onChange={(e) => setEditForm((p) => ({ ...p, weather: e.target.value }))} size="small" select SelectProps={{ native: true }} fullWidth>
              <option value="calm">{t('dashboard.weatherCalm')}</option>
              <option value="windy">{t('dashboard.weatherWindy')}</option>
              <option value="storm">{t('dashboard.weatherStorm')}</option>
            </TextField>
            <TextField label={t('dashboard.traffic')} value={editForm.traffic} onChange={(e) => setEditForm((p) => ({ ...p, traffic: e.target.value }))} size="small" select SelectProps={{ native: true }} fullWidth>
              <option value="low">{t('dashboard.trafficLow')}</option>
              <option value="medium">{t('dashboard.trafficMedium')}</option>
              <option value="high">{t('dashboard.trafficHigh')}</option>
            </TextField>
            {editError && <Alert severity="error">{editError}</Alert>}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={handleEdit} disabled={editLoading || !editForm.vesselName.trim() || !editForm.imoNumber.trim() || !editForm.voyageNumber.trim()}>
            {editLoading ? t('common.loading') : t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteOpen !== null} onClose={() => !deleteLoading && setDeleteOpen(null)} maxWidth="xs" fullWidth PaperProps={{ variant: 'outlined' }}>
        <DialogTitle>{t('common.delete')} {t('vessels.scheduleTitle').toLowerCase()}?</DialogTitle>
        <DialogContent>
          {deleteError && <Alert severity="error" sx={{ mt: 1 }}>{deleteError}</Alert>}
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {t('vessels.deleteConfirm')}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(null)} disabled={deleteLoading}>{t('common.cancel')}</Button>
          <Button variant="contained" color="error" onClick={handleDelete} disabled={deleteLoading}>
            {deleteLoading ? t('common.loading') : t('common.delete')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={assignOpen !== null} onClose={() => setAssignOpen(null)} maxWidth="xs" fullWidth PaperProps={{ variant: 'outlined' }}>
        <DialogTitle>{t('vessels.assignContainer')}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              label={t('containers.containerNumber')}
              value={assignForm.containerNumber}
              onChange={(e) => setAssignForm((p) => ({ ...p, containerNumber: e.target.value }))}
              required
              size="small"
              fullWidth
              sx={{ '& .MuiInputBase-input': { fontFamily: 'monospace' } }}
            />
            <TextField
              label={t('containers.size')}
              value={assignForm.size}
              onChange={(e) => setAssignForm((p) => ({ ...p, size: e.target.value }))}
              size="small"
              select
              SelectProps={{ native: true }}
              fullWidth
            >
              <option value="20">20</option>
              <option value="40">40</option>
            </TextField>
            {assignError && <Alert severity="error">{assignError}</Alert>}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignOpen(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={handleAssign} disabled={assignLoading || !assignForm.containerNumber.trim()}>
            {assignLoading ? t('common.loading') : t('vessels.assign')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
