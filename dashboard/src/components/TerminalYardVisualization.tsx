import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { operationsApi, getApiErrorMessage, type YardSlotResponse } from '../api/client';

const SLOT_STATUS_COLORS: Record<string, { bg: string; border: string }> = {
  FREE: { bg: 'rgba(76, 175, 80, 0.35)', border: '#4caf50' },
  OCCUPIED: { bg: 'rgba(255, 152, 0, 0.4)', border: '#ff9800' },
  BLOCKED: { bg: 'rgba(244, 67, 54, 0.4)', border: '#f44336' },
  MAINTENANCE: { bg: 'rgba(244, 67, 54, 0.25)', border: '#e57373' },
};

function getSlotStyle(status: string) {
  return SLOT_STATUS_COLORS[status] ?? SLOT_STATUS_COLORS.FREE;
}

interface SlotCellProps {
  slot: YardSlotResponse;
  onClick: () => void;
  statusLabel: string;
}

function SlotCell({ slot, onClick, statusLabel }: SlotCellProps) {
  const style = getSlotStyle(slot.status);
  return (
    <Paper
      component="button"
      type="button"
      variant="outlined"
      onClick={onClick}
      sx={{
        aspectRatio: '1',
        minHeight: 56,
        minWidth: 56,
        p: 0.5,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        border: '2px solid',
        borderColor: style.border,
        bgcolor: style.bg,
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        '&:hover': {
          transform: 'scale(1.03)',
          boxShadow: 2,
        },
        '&:focus-visible': {
          outline: '2px solid',
          outlineOffset: 2,
          outlineColor: 'primary.main',
        },
      }}
      aria-label={`Slot ${slot.slotCode}, ${statusLabel}`}
    >
      <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 600, lineHeight: 1.2 }} noWrap>
        {slot.slotCode}
      </Typography>
      {slot.status === 'OCCUPIED' && slot.containerNumber && (
        <Typography variant="caption" color="text.secondary" noWrap sx={{ fontSize: '0.65rem', mt: 0.25 }}>
          {slot.containerNumber.slice(-6)}
        </Typography>
      )}
    </Paper>
  );
}

const EDITABLE_STATUSES = ['FREE', 'BLOCKED', 'MAINTENANCE'] as const;

interface SlotDetailDialogProps {
  slot: YardSlotResponse | null;
  open: boolean;
  onClose: () => void;
  onSlotUpdated?: () => void;
  statusLabel: string;
  t: (key: string) => string;
}

function SlotDetailDialog({ slot, open, onClose, onSlotUpdated, statusLabel, t }: SlotDetailDialogProps) {
  const [statusValue, setStatusValue] = useState(slot?.status ?? 'FREE');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (slot) {
      setStatusValue(slot.status);
      setStatusError(null);
      setDeleteConfirm(false);
      setDeleteError(null);
    }
  }, [slot]);

  const handleStatusChange = useCallback(() => {
    if (!slot || statusValue === slot.status) return;
    setStatusLoading(true);
    setStatusError(null);
    operationsApi
      .updateYardSlotStatus(slot.id, { status: statusValue })
      .then(() => {
        onSlotUpdated?.();
        onClose();
      })
      .catch((e) => setStatusError(getApiErrorMessage(e)))
      .finally(() => setStatusLoading(false));
  }, [slot?.id, slot?.status, statusValue, onSlotUpdated, onClose]);

  const handleDelete = useCallback(() => {
    if (!slot) return;
    setDeleteLoading(true);
    setDeleteError(null);
    operationsApi
      .deleteYardSlot(slot.id)
      .then(() => {
        onSlotUpdated?.();
        onClose();
      })
      .catch((e) => setDeleteError(getApiErrorMessage(e)))
      .finally(() => setDeleteLoading(false));
  }, [slot?.id, onSlotUpdated, onClose]);

  if (!slot) return null;

  const style = getSlotStyle(slot.status);
  const isOccupied = slot.status === 'OCCUPIED';
  const statusOptions = isOccupied
    ? (['OCCUPIED', 'BLOCKED', 'MAINTENANCE'] as const)
    : EDITABLE_STATUSES;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ variant: 'outlined' }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 0 }}>
        <Typography variant="h6" sx={{ fontFamily: 'monospace' }}>
          {t('yard.slotDetails')} {slot.slotCode}
        </Typography>
        <IconButton onClick={onClose} size="small" aria-label={t('common.close')}>
          <Box component="span" sx={{ fontSize: 20, lineHeight: 1 }}>×</Box>
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 1 }}>
          <Box>
            <Typography variant="caption" color="text.secondary">{t('yard.position')}</Typography>
            <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
              Zone {slot.zone} · Stack {slot.stack} · Tier {slot.tier} · Row {slot.row}
            </Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">{t('containers.status')}</Typography>
            <Typography
              variant="body2"
              sx={{
                fontFamily: 'monospace',
                color: style.border,
                fontWeight: 600,
              }}
            >
              {statusLabel}
            </Typography>
          </Box>
        </Box>

        {onSlotUpdated && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>{t('yard.setStatus')}</Typography>
            {statusError && (
              <Typography variant="caption" color="error" sx={{ display: 'block', mb: 1 }}>{statusError}</Typography>
            )}
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel>{t('yard.status')}</InputLabel>
                <Select
                  label={t('yard.status')}
                  value={statusValue}
                  onChange={(e) => setStatusValue(e.target.value as string)}
                >
                  {statusOptions.map((s) => (
                    <MenuItem key={s} value={s} disabled={s === 'OCCUPIED' && isOccupied}>
                      {t(`yard.${s.toLowerCase()}`)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Button
                size="small"
                variant="outlined"
                onClick={handleStatusChange}
                disabled={statusLoading || statusValue === slot.status}
              >
                {statusLoading ? t('common.loading') : t('yard.applyStatus')}
              </Button>
            </Box>
          </Box>
        )}

        {slot.status === 'OCCUPIED' && (slot.containerNumber ?? slot.containerId) && (
          <Paper variant="outlined" sx={{ p: 2, mt: 2, bgcolor: 'action.hover' }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>{t('movements.container')}</Typography>
            <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '0.25rem 1.5rem' }}>
              {slot.containerNumber != null && (
                <>
                  <Typography component="dt" variant="caption" color="text.secondary">Number</Typography>
                  <Typography component="dd" variant="body2" sx={{ fontFamily: 'monospace' }}>{slot.containerNumber}</Typography>
                </>
              )}
              {slot.containerSize != null && (
                <>
                  <Typography component="dt" variant="caption" color="text.secondary">Size</Typography>
                  <Typography component="dd" variant="body2">{slot.containerSize} ft</Typography>
                </>
              )}
              {slot.containerType != null && (
                <>
                  <Typography component="dt" variant="caption" color="text.secondary">Type</Typography>
                  <Typography component="dd" variant="body2">{slot.containerType}</Typography>
                </>
              )}
              {slot.containerStatus != null && (
                <>
                  <Typography component="dt" variant="caption" color="text.secondary">Status</Typography>
                  <Typography component="dd" variant="body2" sx={{ fontFamily: 'monospace' }}>{slot.containerStatus}</Typography>
                </>
              )}
            </Box>
          </Paper>
        )}
        {slot.status === 'OCCUPIED' && !slot.containerNumber && !slot.containerId && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            {t('yard.noContainer')}
          </Typography>
        )}

        {onSlotUpdated && slot.status !== 'OCCUPIED' && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>{t('yard.deleteSlot')}</Typography>
            {deleteError && (
              <Typography variant="caption" color="error" sx={{ display: 'block', mb: 1 }}>{deleteError}</Typography>
            )}
            {!deleteConfirm ? (
              <Button size="small" color="error" variant="outlined" onClick={() => setDeleteConfirm(true)}>
                {t('yard.deleteSlot')}
              </Button>
            ) : (
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <DialogContentText component="span" variant="body2">
                  {t('yard.deleteSlotConfirm')}
                </DialogContentText>
                <Button size="small" color="error" variant="contained" onClick={handleDelete} disabled={deleteLoading}>
                  {deleteLoading ? t('common.loading') : t('common.delete')}
                </Button>
                <Button size="small" onClick={() => setDeleteConfirm(false)} disabled={deleteLoading}>
                  {t('common.cancel')}
                </Button>
              </Box>
            )}
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}

const STATUS_KEYS: Record<string, string> = {
  FREE: 'yard.free',
  OCCUPIED: 'yard.occupied',
  BLOCKED: 'yard.blocked',
  MAINTENANCE: 'yard.maintenance',
};

interface TerminalYardVisualizationProps {
  refreshTrigger?: number;
  onSlotUpdated?: () => void;
}

export function TerminalYardVisualization({ refreshTrigger = 0, onSlotUpdated }: TerminalYardVisualizationProps) {
  const { t } = useTranslation();
  const [slots, setSlots] = useState<YardSlotResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<YardSlotResponse | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    operationsApi
      .getYardSlots()
      .then((data) => !cancelled && setSlots(data))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [refreshTrigger]);

  const handleSlotClick = (slot: YardSlotResponse) => {
    setSelectedSlot(slot);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedSlot(null);
  };

  if (error) {
    return (
      <Typography color="error">
        {error}
      </Typography>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Box sx={{ width: 12, height: 12, borderRadius: 0.5, bgcolor: SLOT_STATUS_COLORS.FREE.border }} />
          <Typography variant="caption">{t('yard.free')}</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Box sx={{ width: 12, height: 12, borderRadius: 0.5, bgcolor: SLOT_STATUS_COLORS.OCCUPIED.border }} />
          <Typography variant="caption">{t('yard.occupied')}</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Box sx={{ width: 12, height: 12, borderRadius: 0.5, bgcolor: SLOT_STATUS_COLORS.BLOCKED.border }} />
          <Typography variant="caption">{t('yard.blocked')}</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Box sx={{ width: 12, height: 12, borderRadius: 0.5, bgcolor: SLOT_STATUS_COLORS.MAINTENANCE.border }} />
          <Typography variant="caption">{t('yard.maintenance')}</Typography>
        </Box>
      </Box>

      {loading ? (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))',
            gap: 1,
          }}
        >
          {Array.from({ length: 24 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" sx={{ aspectRatio: '1', minHeight: 56 }} />
          ))}
        </Box>
      ) : slots.length === 0 ? (
        <Typography color="text.secondary">
          {t('yard.noSlots')}
        </Typography>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(auto-fill, minmax(72px, 1fr))', sm: 'repeat(auto-fill, minmax(80px, 1fr))', md: 'repeat(auto-fill, minmax(88px, 1fr))' },
            gap: 1.5,
          }}
        >
          {slots.map((slot) => (
            <SlotCell
              key={slot.id}
              slot={slot}
              onClick={() => handleSlotClick(slot)}
              statusLabel={t(STATUS_KEYS[slot.status] ?? 'yard.free')}
            />
          ))}
        </Box>
      )}

      <SlotDetailDialog
        slot={selectedSlot}
        open={dialogOpen}
        onClose={handleCloseDialog}
        onSlotUpdated={onSlotUpdated}
        statusLabel={selectedSlot ? t(STATUS_KEYS[selectedSlot.status] ?? 'yard.free') : ''}
        t={t}
      />
    </Box>
  );
}
