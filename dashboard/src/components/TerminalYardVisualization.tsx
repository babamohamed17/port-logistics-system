import {
  Box,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Skeleton,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { operationsApi, type YardSlotResponse } from '../api/client';

const SLOT_STATUS_COLORS: Record<string, { bg: string; border: string; label: string }> = {
  FREE: { bg: 'rgba(76, 175, 80, 0.35)', border: '#4caf50', label: 'Free' },
  OCCUPIED: { bg: 'rgba(255, 152, 0, 0.4)', border: '#ff9800', label: 'Occupied' },
  BLOCKED: { bg: 'rgba(244, 67, 54, 0.4)', border: '#f44336', label: 'Blocked' },
  MAINTENANCE: { bg: 'rgba(244, 67, 54, 0.25)', border: '#e57373', label: 'Maintenance' },
};

function getSlotStyle(status: string) {
  return SLOT_STATUS_COLORS[status] ?? SLOT_STATUS_COLORS.FREE;
}

interface SlotCellProps {
  slot: YardSlotResponse;
  onClick: () => void;
}

function SlotCell({ slot, onClick }: SlotCellProps) {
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
      aria-label={`Slot ${slot.slotCode}, ${style.label}`}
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

interface SlotDetailDialogProps {
  slot: YardSlotResponse | null;
  open: boolean;
  onClose: () => void;
}

function SlotDetailDialog({ slot, open, onClose }: SlotDetailDialogProps) {
  if (!slot) return null;
  const style = getSlotStyle(slot.status);
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ variant: 'outlined' }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 0 }}>
        <Typography variant="h6" sx={{ fontFamily: 'monospace' }}>
          Slot {slot.slotCode}
        </Typography>
        <IconButton onClick={onClose} size="small" aria-label="Close">
          <Box component="span" sx={{ fontSize: 20, lineHeight: 1 }}>×</Box>
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 1 }}>
          <Box>
            <Typography variant="caption" color="text.secondary">Position</Typography>
            <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
              Zone {slot.zone} · Stack {slot.stack} · Tier {slot.tier} · Row {slot.row}
            </Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">Status</Typography>
            <Typography
              variant="body2"
              sx={{
                fontFamily: 'monospace',
                color: style.border,
                fontWeight: 600,
              }}
            >
              {style.label}
            </Typography>
          </Box>
        </Box>
        {slot.status === 'OCCUPIED' && (slot.containerNumber ?? slot.containerId) && (
          <Paper variant="outlined" sx={{ p: 2, mt: 2, bgcolor: 'action.hover' }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Container</Typography>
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
            No container details available for this slot.
          </Typography>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function TerminalYardVisualization() {
  const [slots, setSlots] = useState<YardSlotResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<YardSlotResponse | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    operationsApi
      .getYardSlots()
      .then((data) => !cancelled && setSlots(data))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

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
          <Typography variant="caption">Free</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Box sx={{ width: 12, height: 12, borderRadius: 0.5, bgcolor: SLOT_STATUS_COLORS.OCCUPIED.border }} />
          <Typography variant="caption">Occupied</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Box sx={{ width: 12, height: 12, borderRadius: 0.5, bgcolor: SLOT_STATUS_COLORS.BLOCKED.border }} />
          <Typography variant="caption">Blocked</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Box sx={{ width: 12, height: 12, borderRadius: 0.5, bgcolor: SLOT_STATUS_COLORS.MAINTENANCE.border }} />
          <Typography variant="caption">Maintenance</Typography>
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
          No yard slots found. Add location slots to the operations database to see the grid.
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
            <SlotCell key={slot.id} slot={slot} onClick={() => handleSlotClick(slot)} />
          ))}
        </Box>
      )}

      <SlotDetailDialog slot={selectedSlot} open={dialogOpen} onClose={handleCloseDialog} />
    </Box>
  );
}
