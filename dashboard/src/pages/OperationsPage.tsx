import {
  Alert,
  Box,
  Button,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader';
import { operationsApi, getApiErrorMessage } from '../api/client';
import type {
  GateInRequest,
  GateOutRequest,
  AssignContainerToVesselRequest,
  VesselListItemResponse,
  YardSlotResponse,
  MoveContainerRequest,
  MoveContainerMovementType,
  ClientResponse,
} from '../api/client';

export function OperationsPage() {
  const { t } = useTranslation();
  const [gateInForm, setGateInForm] = useState<GateInRequest & { clientId?: number }>({
    containerNumber: '',
    size: '40',
    type: 'DRY',
    owner: '',
    clientId: undefined,
    targetSlotCode: '',
  });
  const [gateOutForm, setGateOutForm] = useState<GateOutRequest>({ containerNumber: '' });
  const [assignForm, setAssignForm] = useState<AssignContainerToVesselRequest>({
    containerNumber: '',
    vesselId: 0,
    assignmentType: 'LOAD',
  });
  const [moveForm, setMoveForm] = useState<{
    containerNumber: string;
    movementType: MoveContainerMovementType;
    fromSlotId: number;
    toSlotId: number;
    vesselId: number;
  }>({
    containerNumber: '',
    movementType: 'RELOCATE',
    fromSlotId: 0,
    toSlotId: 0,
    vesselId: 0,
  });
  const [vessels, setVessels] = useState<VesselListItemResponse[]>([]);
  const [yardSlots, setYardSlots] = useState<YardSlotResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [gateInLoading, setGateInLoading] = useState(false);
  const [gateOutLoading, setGateOutLoading] = useState(false);
  const [assignLoading, setAssignLoading] = useState(false);
  const [moveLoading, setMoveLoading] = useState(false);
  const [gateInSuccess, setGateInSuccess] = useState<string | null>(null);
  const [gateOutSuccess, setGateOutSuccess] = useState<string | null>(null);
  const [assignSuccess, setAssignSuccess] = useState<string | null>(null);
  const [moveSuccess, setMoveSuccess] = useState<string | null>(null);
  const [gateInError, setGateInError] = useState<string | null>(null);
  const [gateOutError, setGateOutError] = useState<string | null>(null);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);

  useEffect(() => {
    operationsApi.getVessels().then(setVessels).catch(() => setVessels([]));
    operationsApi.getYardSlots().then(setYardSlots).catch(() => setYardSlots([]));
    operationsApi.getClients().then(setClients).catch(() => setClients([]));
  }, []);

  const handleGateIn = () => {
    if (!gateInForm.containerNumber.trim()) return;
    setGateInError(null);
    setGateInSuccess(null);
    setGateInLoading(true);
    operationsApi
      .gateIn({
        containerNumber: gateInForm.containerNumber.trim(),
        size: gateInForm.size || '40',
        type: gateInForm.type || 'DRY',
        owner: gateInForm.owner?.trim() || undefined,
        clientId: gateInForm.clientId && gateInForm.clientId > 0 ? gateInForm.clientId : undefined,
        targetSlotCode: gateInForm.targetSlotCode?.trim() || undefined,
      })
      .then((res) => {
        setGateInSuccess(`Container ${res.containerNumber} gated in. Status: ${res.containerStatus}.${res.slotCode ? ` Slot: ${res.slotCode}` : ''}`);
        setGateInForm((p) => ({ ...p, containerNumber: '', targetSlotCode: '', owner: '', clientId: undefined }));
      })
      .catch((e) => setGateInError(getApiErrorMessage(e)))
      .finally(() => setGateInLoading(false));
  };

  const handleGateOut = () => {
    if (!gateOutForm.containerNumber?.trim()) return;
    setGateOutError(null);
    setGateOutSuccess(null);
    setGateOutLoading(true);
    operationsApi
      .gateOut({ containerNumber: gateOutForm.containerNumber.trim() })
      .then((res) => {
        setGateOutSuccess(`Container ${res.containerNumber} gated out.`);
        setGateOutForm({ containerNumber: '' });
      })
      .catch((e) => setGateOutError(getApiErrorMessage(e)))
      .finally(() => setGateOutLoading(false));
  };

  const handleAssignToVessel = () => {
    if (!assignForm.containerNumber.trim() || !assignForm.vesselId) return;
    setAssignError(null);
    setAssignSuccess(null);
    setAssignLoading(true);
    operationsApi
      .assignContainerToVessel({
        containerNumber: assignForm.containerNumber.trim(),
        vesselId: assignForm.vesselId,
        assignmentType: assignForm.assignmentType,
      })
      .then((res) => {
        setAssignSuccess(
          `Container assigned to vessel (${res.assignmentType}). Assignment ID: ${res.assignmentId}.`
        );
        setAssignForm((p) => ({ ...p, containerNumber: '' }));
      })
      .catch((e) => setAssignError(getApiErrorMessage(e)))
      .finally(() => setAssignLoading(false));
  };

  const handleMoveContainer = () => {
    const cn = moveForm.containerNumber.trim();
    if (!cn) return;
    if (moveForm.movementType === 'RELOCATE' && (!moveForm.fromSlotId || !moveForm.toSlotId)) {
      setMoveError('RELOCATE requires From slot and To slot.');
      return;
    }
    if (moveForm.movementType === 'LOAD' && !moveForm.vesselId) {
      setMoveError('LOAD requires a vessel.');
      return;
    }
    if (moveForm.movementType === 'DISCHARGE' && (!moveForm.vesselId || !moveForm.toSlotId)) {
      setMoveError('DISCHARGE requires vessel and To slot.');
      return;
    }
    setMoveError(null);
    setMoveSuccess(null);
    setMoveLoading(true);
    operationsApi
      .searchContainer(cn)
      .then((tracking) => {
        const body: MoveContainerRequest = {
          containerId: tracking.containerId,
          movementType: moveForm.movementType,
        };
        if (moveForm.movementType === 'RELOCATE') {
          body.fromSlotId = moveForm.fromSlotId;
          body.toSlotId = moveForm.toSlotId;
        } else if (moveForm.movementType === 'LOAD') {
          body.vesselId = moveForm.vesselId;
          if (moveForm.fromSlotId) body.fromSlotId = moveForm.fromSlotId;
        } else {
          body.vesselId = moveForm.vesselId;
          body.toSlotId = moveForm.toSlotId;
        }
        return operationsApi.moveContainer(body);
      })
      .then((res) => {
        setMoveSuccess(
          `Move completed: ${res.movementType}${res.fromSlotCode ? ` ${res.fromSlotCode} → ` : ''}${res.toSlotCode || 'vessel'}.`
        );
        setMoveForm((p) => ({ ...p, containerNumber: '', fromSlotId: 0, toSlotId: 0, vesselId: 0 }));
      })
      .catch((e) => setMoveError(getApiErrorMessage(e)))
      .finally(() => setMoveLoading(false));
  };

  const freeSlots = yardSlots.filter((s) => s.status === 'FREE');
  const occupiedOrAnySlots = yardSlots.filter((s) => s.status === 'OCCUPIED' || s.status === 'FREE');

  return (
    <>
      <PageHeader
        title={t('operations.title')}
        subtitle={t('operations.subtitle')}
      />
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom sx={{ letterSpacing: '0.05em' }}>
              {t('operations.gateIn')}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {t('operations.gateIn')} — register container entering; optionally assign yard slot.
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                label={t('containers.containerNumber')}
                value={gateInForm.containerNumber}
                onChange={(e) => setGateInForm((p) => ({ ...p, containerNumber: e.target.value }))}
                required
                size="small"
                placeholder="e.g. MSCU1234567"
                sx={{ '& .MuiInputBase-input': { fontFamily: 'monospace' } }}
              />
              <Box sx={{ display: 'flex', gap: 2 }}>
                <TextField
                  label={t('containers.size')}
                  value={gateInForm.size}
                  onChange={(e) => setGateInForm((p) => ({ ...p, size: e.target.value }))}
                  size="small"
                  select
                  SelectProps={{ native: true }}
                  sx={{ minWidth: 100 }}
                >
                  <option value="20">20</option>
                  <option value="40">40</option>
                </TextField>
                <TextField
label={t('containers.type')}
              value={gateInForm.type}
                  onChange={(e) => setGateInForm((p) => ({ ...p, type: e.target.value }))}
                  size="small"
                  select
                  SelectProps={{ native: true }}
                  sx={{ minWidth: 120 }}
                >
                  <option value="DRY">DRY</option>
                  <option value="REEFER">REEFER</option>
                  <option value="TANK">TANK</option>
                </TextField>
              </Box>
              <TextField
                label={t('operations.clientOptional')}
                value={gateInForm.clientId ?? ''}
                onChange={(e) => setGateInForm((p) => ({ ...p, clientId: e.target.value === '' ? undefined : Number(e.target.value) }))}
                size="small"
                fullWidth
                select
                SelectProps={{ displayEmpty: true }}
              >
                <MenuItem value="">{t('operations.noClient')}</MenuItem>
                {clients.map((c) => (
                  <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                ))}
              </TextField>
              <TextField
                label={t('operations.ownerOptional')}
                value={gateInForm.owner ?? ''}
                onChange={(e) => setGateInForm((p) => ({ ...p, owner: e.target.value }))}
                size="small"
                placeholder="If no client selected"
              />
              <TextField
                label={t('operations.targetSlot')}
                value={gateInForm.targetSlotCode}
                onChange={(e) => setGateInForm((p) => ({ ...p, targetSlotCode: e.target.value }))}
                size="small"
                placeholder="e.g. A-01-01-01"
                sx={{ '& .MuiInputBase-input': { fontFamily: 'monospace' } }}
              />
              {gateInError && <Alert severity="error">{gateInError}</Alert>}
              {gateInSuccess && <Alert severity="success">{gateInSuccess}</Alert>}
              <Button variant="contained" onClick={handleGateIn} disabled={gateInLoading || !gateInForm.containerNumber.trim()}>
                {gateInLoading ? t('common.loading') : t('operations.gateIn')}
              </Button>
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom sx={{ letterSpacing: '0.05em' }}>
              {t('operations.gateOut')}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {t('operations.gateOut')} — record container leaving.
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                label={t('containers.containerNumber')}
                value={gateOutForm.containerNumber ?? ''}
                onChange={(e) => setGateOutForm({ containerNumber: e.target.value })}
                required
                size="small"
                placeholder="e.g. MSCU1234567"
                sx={{ '& .MuiInputBase-input': { fontFamily: 'monospace' } }}
              />
              {gateOutError && <Alert severity="error">{gateOutError}</Alert>}
              {gateOutSuccess && <Alert severity="success">{gateOutSuccess}</Alert>}
              <Button variant="contained" color="secondary" onClick={handleGateOut} disabled={gateOutLoading || !gateOutForm.containerNumber?.trim()}>
                {gateOutLoading ? t('common.loading') : t('operations.gateOut')}
              </Button>
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom sx={{ letterSpacing: '0.05em' }}>
              {t('operations.assignToVessel')}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {t('operations.assignToVessel')} — assign yard container for load or discharge.
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                label={t('containers.containerNumber')}
                value={assignForm.containerNumber}
                onChange={(e) => setAssignForm((p) => ({ ...p, containerNumber: e.target.value }))}
                required
                size="small"
                placeholder="e.g. MSCU1234567"
                sx={{ '& .MuiInputBase-input': { fontFamily: 'monospace' } }}
              />
              <FormControl size="small" fullWidth required>
                <InputLabel>{t('operations.vessel')}</InputLabel>
                <Select
                  value={assignForm.vesselId || ''}
                  label={t('operations.vessel')}
                  onChange={(e) => setAssignForm((p) => ({ ...p, vesselId: Number(e.target.value) }))}
                >
                  <MenuItem value="">
                    <em>Select vessel</em>
                  </MenuItem>
                  {vessels.map((v) => (
                    <MenuItem key={v.id} value={v.id}>
                      {v.vesselName} – {v.voyageNumber}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" fullWidth>
                <InputLabel>Assignment type</InputLabel>
                <Select
                  value={assignForm.assignmentType}
                  label={t('operations.assignmentType')}
                  onChange={(e) =>
                    setAssignForm((p) => ({
                      ...p,
                      assignmentType: e.target.value as 'LOAD' | 'DISCHARGE',
                    }))
                  }
                >
                  <MenuItem value="LOAD">LOAD</MenuItem>
                  <MenuItem value="DISCHARGE">DISCHARGE</MenuItem>
                </Select>
              </FormControl>
              {assignError && <Alert severity="error">{assignError}</Alert>}
              {assignSuccess && <Alert severity="success">{assignSuccess}</Alert>}
              <Button
                variant="contained"
                onClick={handleAssignToVessel}
                disabled={
                  assignLoading ||
                  !assignForm.containerNumber.trim() ||
                  !assignForm.vesselId
                }
              >
                {assignLoading ? t('common.loading') : t('operations.assignToVessel')}
              </Button>
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom sx={{ letterSpacing: '0.05em' }}>
              {t('operations.moveContainer')}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Relocate within yard, or load to / discharge from vessel. Container is looked up by number.
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                label={t('containers.containerNumber')}
                value={moveForm.containerNumber}
                onChange={(e) => setMoveForm((p) => ({ ...p, containerNumber: e.target.value }))}
                required
                size="small"
                placeholder="e.g. MSCU1234567"
                sx={{ '& .MuiInputBase-input': { fontFamily: 'monospace' } }}
              />
              <FormControl size="small" fullWidth required>
                <InputLabel>Movement type</InputLabel>
                <Select
                  value={moveForm.movementType}
                  label="Movement type"
                  onChange={(e) =>
                    setMoveForm((p) => ({ ...p, movementType: e.target.value as MoveContainerMovementType }))
                  }
                >
                  <MenuItem value="RELOCATE">RELOCATE (yard → yard)</MenuItem>
                  <MenuItem value="LOAD">LOAD (yard → vessel)</MenuItem>
                  <MenuItem value="DISCHARGE">DISCHARGE (vessel → yard)</MenuItem>
                </Select>
              </FormControl>
              {moveForm.movementType === 'RELOCATE' && (
                <>
                  <FormControl size="small" fullWidth required>
                    <InputLabel>From slot</InputLabel>
                    <Select
                      value={moveForm.fromSlotId || ''}
                      label="From slot"
                      onChange={(e) => setMoveForm((p) => ({ ...p, fromSlotId: Number(e.target.value) }))}
                    >
                      <MenuItem value="">
                        <em>Select slot</em>
                      </MenuItem>
                      {occupiedOrAnySlots.map((s) => (
                        <MenuItem key={s.id} value={s.id}>
                          {s.slotCode} {s.status === 'OCCUPIED' ? '(occupied)' : ''}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl size="small" fullWidth required>
                    <InputLabel>To slot</InputLabel>
                    <Select
                      value={moveForm.toSlotId || ''}
                      label="To slot"
                      onChange={(e) => setMoveForm((p) => ({ ...p, toSlotId: Number(e.target.value) }))}
                    >
                      <MenuItem value="">
                        <em>Select slot</em>
                      </MenuItem>
                      {freeSlots.map((s) => (
                        <MenuItem key={s.id} value={s.id}>
                          {s.slotCode}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </>
              )}
              {moveForm.movementType === 'LOAD' && (
                <>
                  <FormControl size="small" fullWidth required>
                    <InputLabel>Vessel</InputLabel>
                    <Select
                      value={moveForm.vesselId || ''}
                      label="Vessel"
                      onChange={(e) => setMoveForm((p) => ({ ...p, vesselId: Number(e.target.value) }))}
                    >
                      <MenuItem value="">
                        <em>Select vessel</em>
                      </MenuItem>
                      {vessels.map((v) => (
                        <MenuItem key={v.id} value={v.id}>
                          {v.vesselName} – {v.voyageNumber}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl size="small" fullWidth>
                    <InputLabel>From slot (optional)</InputLabel>
                    <Select
                      value={moveForm.fromSlotId || ''}
                      label="From slot (optional)"
                      onChange={(e) => setMoveForm((p) => ({ ...p, fromSlotId: Number(e.target.value) || 0 }))}
                    >
                      <MenuItem value="">
                        <em>Use container&apos;s current slot</em>
                      </MenuItem>
                      {occupiedOrAnySlots.map((s) => (
                        <MenuItem key={s.id} value={s.id}>
                          {s.slotCode} {s.containerNumber ? ` – ${s.containerNumber}` : ''}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </>
              )}
              {moveForm.movementType === 'DISCHARGE' && (
                <>
                  <FormControl size="small" fullWidth required>
                    <InputLabel>Vessel</InputLabel>
                    <Select
                      value={moveForm.vesselId || ''}
                      label="Vessel"
                      onChange={(e) => setMoveForm((p) => ({ ...p, vesselId: Number(e.target.value) }))}
                    >
                      <MenuItem value="">
                        <em>Select vessel</em>
                      </MenuItem>
                      {vessels.map((v) => (
                        <MenuItem key={v.id} value={v.id}>
                          {v.vesselName} – {v.voyageNumber}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl size="small" fullWidth required>
                    <InputLabel>To slot</InputLabel>
                    <Select
                      value={moveForm.toSlotId || ''}
                      label="To slot"
                      onChange={(e) => setMoveForm((p) => ({ ...p, toSlotId: Number(e.target.value) }))}
                    >
                      <MenuItem value="">
                        <em>Select slot</em>
                      </MenuItem>
                      {freeSlots.map((s) => (
                        <MenuItem key={s.id} value={s.id}>
                          {s.slotCode}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </>
              )}
              {moveError && <Alert severity="error">{moveError}</Alert>}
              {moveSuccess && <Alert severity="success">{moveSuccess}</Alert>}
              <Button
                variant="contained"
                onClick={handleMoveContainer}
                disabled={
                  moveLoading ||
                  !moveForm.containerNumber.trim() ||
                  (moveForm.movementType === 'RELOCATE' && (!moveForm.fromSlotId || !moveForm.toSlotId)) ||
                  (moveForm.movementType === 'LOAD' && !moveForm.vesselId) ||
                  (moveForm.movementType === 'DISCHARGE' && (!moveForm.vesselId || !moveForm.toSlotId))
                }
              >
                {moveLoading ? t('common.loading') : t('operations.moveContainer')}
              </Button>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </>
  );
}
