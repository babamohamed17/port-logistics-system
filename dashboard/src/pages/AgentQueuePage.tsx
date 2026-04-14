import {
  Alert,
  Button,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import {
  getApiErrorMessage,
  operationsApi,
  type AgentOperationIssueDto,
  type BulkRelocateSuggestionDto,
  type ClientRequestDto,
  type OverdueContainerDto,
  type UpdateClientRequestStatusPayload,
} from '../api/client';
import { PageHeader } from '../components/layout/PageHeader';

const STATUS_OPTIONS: UpdateClientRequestStatusPayload['status'][] = [
  'PENDING',
  'IN_PROGRESS',
  'APPROVED',
  'REJECTED',
  'COMPLETED',
];

export function AgentQueuePage() {
  const [items, setItems] = useState<ClientRequestDto[]>([]);
  const [issues, setIssues] = useState<AgentOperationIssueDto[]>([]);
  const [overdue, setOverdue] = useState<OverdueContainerDto[]>([]);
  const [suggestions, setSuggestions] = useState<BulkRelocateSuggestionDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selected, setSelected] = useState<ClientRequestDto | null>(null);
  const [status, setStatus] = useState<UpdateClientRequestStatusPayload['status']>('IN_PROGRESS');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [bulkContainers, setBulkContainers] = useState('');
  const [bulkVesselId, setBulkVesselId] = useState('');
  const [conflictContainer, setConflictContainer] = useState('');
  const [conflictTargetSlot, setConflictTargetSlot] = useState('');
  const [missingLinkContainer, setMissingLinkContainer] = useState('');
  const [missingLinkClientId, setMissingLinkClientId] = useState('');
  const [movementId, setMovementId] = useState('');
  const [movementTargetStatus, setMovementTargetStatus] = useState<'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'FAILED'>('COMPLETED');

  const load = async () => {
    setError(null);
    try {
      const [reqs, opsIssues, overdueItems, relocate] = await Promise.all([
        operationsApi.getAgentRequests(),
        operationsApi.getFailedOrBlockedOperations(),
        operationsApi.getOverdueContainers(),
        operationsApi.getBulkRelocateSuggestions(),
      ]);
      setItems(reqs);
      setIssues(opsIssues);
      setOverdue(overdueItems);
      setSuggestions(relocate);
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const open = (row: ClientRequestDto) => {
    setSelected(row);
    setStatus((row.status as UpdateClientRequestStatusPayload['status']) || 'IN_PROGRESS');
    setNote('');
  };

  const save = async () => {
    if (!selected) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await operationsApi.updateAgentRequestStatus(selected.id, { status, note: note.trim() || undefined });
      setSuccess(`Request #${selected.id} updated to ${status}.`);
      setSelected(null);
      await load();
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const runBulkAssign = async () => {
    setError(null);
    setSuccess(null);
    try {
      const containerNumbers = bulkContainers.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean);
      const vesselId = Number(bulkVesselId);
      const result = await operationsApi.bulkAssignVessel({ vesselId, containerNumbers });
      setSuccess(`Bulk assign done: ${result.assigned}/${result.requested} assigned, ${result.failed} failed.`);
      await load();
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  const resolveSlotConflict = async () => {
    try {
      await operationsApi.resolveSlotConflict({ containerNumber: conflictContainer, targetSlotCode: conflictTargetSlot });
      setSuccess('Slot conflict resolved.');
      await load();
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  const resolveMissingLink = async () => {
    try {
      await operationsApi.resolveMissingClientLink({ containerNumber: missingLinkContainer, clientId: Number(missingLinkClientId) });
      setSuccess('Missing client link resolved.');
      await load();
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  const resolveMovementState = async () => {
    try {
      await operationsApi.resolveInvalidMovementState({ movementId: Number(movementId), targetStatus: movementTargetStatus });
      setSuccess('Invalid movement state resolved.');
      await load();
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader title="Operations Queue" subtitle="Process client requests and update workflow statuses." />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Pending requests from clients</Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Container</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell>Created</TableCell>
              <TableCell>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>No requests in queue.</TableCell>
              </TableRow>
            ) : items.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.id}</TableCell>
                <TableCell>{row.requestType}</TableCell>
                <TableCell><Chip size="small" label={row.status} /></TableCell>
                <TableCell>{row.containerNumber ?? '-'}</TableCell>
                <TableCell>{row.reason ?? '-'}</TableCell>
                <TableCell>{row.createdAt ? new Date(row.createdAt).toLocaleString() : '-'}</TableCell>
                <TableCell>
                  <Button size="small" variant="outlined" onClick={() => open(row)}>Process</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mt: 2 }}>
        <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>Failed / blocked operations</Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Type</TableCell>
                <TableCell>Severity</TableCell>
                <TableCell>Container</TableCell>
                <TableCell>Reference</TableCell>
                <TableCell>Details</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {issues.length === 0 ? (
                <TableRow><TableCell colSpan={5}>No active issues.</TableCell></TableRow>
              ) : issues.map((it, i) => (
                <TableRow key={`${it.reference ?? 'ISS'}-${i}`}>
                  <TableCell>{it.type}</TableCell>
                  <TableCell><Chip size="small" label={it.severity} /></TableCell>
                  <TableCell>{it.containerNumber ?? '-'}</TableCell>
                  <TableCell>{it.reference ?? '-'}</TableCell>
                  <TableCell>{it.details}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>Overdue containers</Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Container</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Dwell (h)</TableCell>
                <TableCell>Slot</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {overdue.length === 0 ? (
                <TableRow><TableCell colSpan={4}>No overdue containers.</TableCell></TableRow>
              ) : overdue.slice(0, 20).map((it) => (
                <TableRow key={it.containerId}>
                  <TableCell>{it.containerNumber}</TableCell>
                  <TableCell>{it.status}</TableCell>
                  <TableCell>{it.dwellHours}</TableCell>
                  <TableCell>{it.currentSlotCode ?? '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      </Stack>

      <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Bulk actions</Typography>
        <Stack spacing={2}>
          <TextField label="Vessel ID" value={bulkVesselId} onChange={(e) => setBulkVesselId(e.target.value)} />
          <TextField
            label="Container numbers (comma/space separated)"
            value={bulkContainers}
            onChange={(e) => setBulkContainers(e.target.value)}
            multiline
            minRows={2}
          />
          <Button variant="contained" onClick={runBulkAssign}>Bulk assign vessel</Button>
          <Typography variant="subtitle2">Bulk relocate suggestions</Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Container</TableCell>
                <TableCell>From</TableCell>
                <TableCell>To</TableCell>
                <TableCell>Reason</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {suggestions.length === 0 ? (
                <TableRow><TableCell colSpan={4}>No relocation suggestions.</TableCell></TableRow>
              ) : suggestions.map((s) => (
                <TableRow key={`${s.containerId}-${s.toSlotCode}`}>
                  <TableCell>{s.containerNumber}</TableCell>
                  <TableCell>{s.fromSlotCode}</TableCell>
                  <TableCell>{s.toSlotCode}</TableCell>
                  <TableCell>{s.reason}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Exception resolution</Typography>
        <Stack spacing={2}>
          <Typography variant="subtitle2">Slot conflict</Typography>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1}>
            <TextField label="Container number" value={conflictContainer} onChange={(e) => setConflictContainer(e.target.value)} />
            <TextField label="Target slot code" value={conflictTargetSlot} onChange={(e) => setConflictTargetSlot(e.target.value)} />
            <Button variant="outlined" onClick={resolveSlotConflict}>Resolve</Button>
          </Stack>
          <Typography variant="subtitle2">Missing client link</Typography>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1}>
            <TextField label="Container number" value={missingLinkContainer} onChange={(e) => setMissingLinkContainer(e.target.value)} />
            <TextField label="Client ID" value={missingLinkClientId} onChange={(e) => setMissingLinkClientId(e.target.value)} />
            <Button variant="outlined" onClick={resolveMissingLink}>Resolve</Button>
          </Stack>
          <Typography variant="subtitle2">Invalid movement state</Typography>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1}>
            <TextField label="Movement ID" value={movementId} onChange={(e) => setMovementId(e.target.value)} />
            <Select value={movementTargetStatus} onChange={(e) => setMovementTargetStatus(e.target.value as typeof movementTargetStatus)}>
              {['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'FAILED'].map((s) => (
                <MenuItem key={s} value={s}>{s}</MenuItem>
              ))}
            </Select>
            <Button variant="outlined" onClick={resolveMovementState}>Resolve</Button>
          </Stack>
        </Stack>
      </Paper>

      <Dialog open={!!selected} onClose={() => setSelected(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Process request</DialogTitle>
        <DialogContent dividers>
          {selected && (
            <Stack spacing={2}>
              <Typography variant="body2">
                Request #{selected.id} • {selected.requestType} • {selected.containerNumber ?? 'No container'}
              </Typography>
              <Select value={status} onChange={(e) => setStatus(e.target.value as UpdateClientRequestStatusPayload['status'])}>
                {STATUS_OPTIONS.map((s) => (
                  <MenuItem key={s} value={s}>{s}</MenuItem>
                ))}
              </Select>
              <TextField
                label="Note"
                multiline
                minRows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <Button variant="contained" onClick={save} disabled={saving}>
                {saving ? 'Saving...' : 'Update status'}
              </Button>
            </Stack>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
