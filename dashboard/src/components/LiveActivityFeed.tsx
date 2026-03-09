import {
  Box,
  Chip,
  Paper,
  Typography,
} from '@mui/material';
import type { OperationsEvent } from '../context/OperationsEventContext';
import { useOperationsEvents } from '../context/OperationsEventContext';

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return iso;
  }
}

function eventSummary(ev: OperationsEvent): string {
  const cn = ev.containerNumber ?? (ev.containerId != null ? `#${ev.containerId}` : '');
  switch (ev.type) {
    case 'GATE_IN':
      return `Gate in ${cn}${ev.slotCode ? ` → ${ev.slotCode}` : ''}`;
    case 'GATE_OUT':
      return `Gate out ${cn}`;
    case 'MOVE':
      return `${ev.movementType ?? 'Move'} ${cn}${ev.fromSlotCode || ev.toSlotCode ? ` ${ev.fromSlotCode ?? '?'} → ${ev.toSlotCode ?? '?'}` : ''}`;
    case 'ASSIGN':
      return `Assign ${cn} (${ev.movementType ?? '—'})`;
    default:
      return `${ev.type ?? 'Event'} ${cn}`.trim();
  }
}

export function LiveActivityFeed() {
  const { events, connected } = useOperationsEvents();

  return (
    <Paper variant="outlined" sx={{ overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h6" sx={{ letterSpacing: '0.05em' }}>
          Live activity
        </Typography>
        <Chip
          size="small"
          label={connected ? 'Live' : 'Disconnected'}
          color={connected ? 'success' : 'default'}
          sx={{ fontFamily: 'monospace', fontSize: '0.7rem' }}
        />
      </Box>
      <Box sx={{ flex: 1, overflow: 'auto', maxHeight: 320, p: 1 }}>
        {events.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 2, px: 1 }}>
            No recent operations. Events appear here when containers are gated in/out, moved, or assigned.
          </Typography>
        ) : (
          events.map((ev) => (
            <Box
              key={ev.id}
              sx={{
                py: 1,
                px: 1.5,
                borderBottom: '1px solid',
                borderColor: 'divider',
                '&:last-of-type': { borderBottom: 'none' },
              }}
            >
              <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                {eventSummary(ev)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {formatTime(ev.timestamp)}
              </Typography>
            </Box>
          ))
        )}
      </Box>
    </Paper>
  );
}
