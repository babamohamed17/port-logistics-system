import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyticsApi, getApiErrorMessage, operationsApi, type ClientRequestDto, type ClientStatsDto, type GovernancePolicyDto, type YardSlotResponse } from '../api/client';
import { approveUser, listClientMappingIssues, listRoleChangeAudit, listUsers } from '../api/auth';
import type { RoleChangeAuditItem, UserListItem } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/layout/PageHeader';

const DEFAULT_POLICY: GovernancePolicyDto = {
  maxDwellThresholdHours: 168,
  alertThresholdPercent: 85,
  blockedMaintenanceLimit: 15,
};

export function AdminGovernancePage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const role = (user?.role ?? '').toUpperCase();
  const isAdmin = role === 'ADMIN';

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [clientStats, setClientStats] = useState<ClientStatsDto[]>([]);
  const [requests, setRequests] = useState<ClientRequestDto[]>([]);
  const [yardSlots, setYardSlots] = useState<YardSlotResponse[]>([]);
  const [throughput, setThroughput] = useState<{ date: string; teuIn: number; teuOut: number }[]>([]);
  const [policy, setPolicy] = useState<GovernancePolicyDto>(DEFAULT_POLICY);
  const [roleAudit, setRoleAudit] = useState<RoleChangeAuditItem[]>([]);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditPage, setAuditPage] = useState(0);
  const [auditTotalPages, setAuditTotalPages] = useState(0);
  const [mappingIssues, setMappingIssues] = useState<UserListItem[]>([]);
  const [mappingSearch, setMappingSearch] = useState('');
  const [mappingPage, setMappingPage] = useState(0);
  const [mappingTotalPages, setMappingTotalPages] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) return;
    Promise.all([
      listUsers(),
      operationsApi.getClientsStats(),
      operationsApi.getAgentRequests(),
      operationsApi.getYardSlots(),
      analyticsApi.getDailyThroughput(14),
      operationsApi.getGovernancePolicy(),
    ])
      .then(([u, stats, req, slots, thr, pol]) => {
        setUsers(u);
        setClientStats(stats);
        setRequests(req);
        setYardSlots(slots);
        setThroughput(thr);
        setPolicy(pol);
      })
      .catch((e) => setError(getApiErrorMessage(e)));
  }, [isAuthenticated, isAdmin]);

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) return;
    listRoleChangeAudit({ q: auditSearch, page: auditPage, size: 20 })
      .then((res) => {
        setRoleAudit(res.content);
        setAuditTotalPages(res.totalPages);
      })
      .catch((e) => setError(getApiErrorMessage(e)));
  }, [isAuthenticated, isAdmin, auditSearch, auditPage]);

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) return;
    listClientMappingIssues({ q: mappingSearch, page: mappingPage, size: 20 })
      .then((res) => {
        setMappingIssues(res.content);
        setMappingTotalPages(res.totalPages);
      })
      .catch((e) => setError(getApiErrorMessage(e)));
  }, [isAuthenticated, isAdmin, mappingSearch, mappingPage]);

  useEffect(() => {
    if (isAuthenticated && !isAdmin) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, isAdmin, navigate]);

  const governance = useMemo(() => {
    const pendingApprovals = users.filter((u) => !u.approved).length;
    const clientUsers = users.filter((u) => (u.role ?? '').toUpperCase() === 'CLIENT');
    const clientWithoutMapping = clientUsers.filter((u) => !u.operationsClientId).length;
    const statusCounts = requests.reduce<Record<string, number>>((acc, r) => {
      acc[r.status] = (acc[r.status] ?? 0) + 1;
      return acc;
    }, {});
    const blockedOrMaintenance = yardSlots.filter((s) => s.status === 'BLOCKED' || s.status === 'MAINTENANCE').length;
    const zoneOccupancy = yardSlots.reduce<Record<string, { total: number; occupied: number }>>((acc, slot) => {
      const z = slot.zone || 'UNKNOWN';
      if (!acc[z]) acc[z] = { total: 0, occupied: 0 };
      acc[z].total += 1;
      if (slot.status === 'OCCUPIED') acc[z].occupied += 1;
      return acc;
    }, {});
    return { pendingApprovals, clientWithoutMapping, statusCounts, blockedOrMaintenance, zoneOccupancy };
  }, [users, requests, yardSlots]);

  const savePolicy = async () => {
    try {
      if ((policy.alertThresholdPercent ?? 0) < 1 || (policy.alertThresholdPercent ?? 0) > 100) {
        setError('Alert threshold must be between 1 and 100.');
        return;
      }
      if ((policy.maxDwellThresholdHours ?? 0) < 24) {
        setError('Max dwell threshold must be at least 24 hours.');
        return;
      }
      const saved = await operationsApi.updateGovernancePolicy(policy);
      setPolicy(saved);
      setSuccess('Policy controls saved.');
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  const approve = async (id: number) => {
    try {
      const updated = await approveUser(id);
      setUsers((all) => all.map((u) => (u.id === id ? updated : u)));
      setSuccess(`User ${updated.username} approved.`);
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  const exportCsv = (filename: string, headers: string[], rows: string[][]) => {
    const escape = (v: string) => `"${(v ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isAuthenticated || !isAdmin) return null;

  return (
    <>
      <PageHeader
        title="Admin Governance"
        subtitle="Approvals, mapping checks, business overview, and policy controls."
      />
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>{success}</Alert>}

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12} md={4}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">User approvals pending</Typography>
            <Typography variant="h4">{governance.pendingApprovals}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">Client-user mapping issues</Typography>
            <Typography variant="h4">{governance.clientWithoutMapping}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">Blocked/Maintenance slots</Typography>
            <Typography variant="h4">{governance.blockedOrMaintenance}</Typography>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12} lg={6}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Role change audit</Typography>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ mb: 1 }}>
              <TextField
                size="small"
                label="Search user / role / changed by"
                value={auditSearch}
                onChange={(e) => {
                  setAuditSearch(e.target.value);
                  setAuditPage(0);
                }}
              />
              <Button
                variant="outlined"
                onClick={() =>
                  exportCsv(
                    'role-change-audit.csv',
                    ['User', 'From Role', 'To Role', 'Changed By', 'Changed At'],
                    roleAudit.map((a) => [
                      a.targetUsername ?? '',
                      a.fromRole ?? '',
                      a.toRole ?? '',
                      a.changedBy ?? '',
                      a.changedAt ? new Date(a.changedAt).toISOString() : '',
                    ])
                  )
                }
              >
                Export CSV
              </Button>
            </Stack>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>User</TableCell>
                  <TableCell>From</TableCell>
                  <TableCell>To</TableCell>
                  <TableCell>Changed by</TableCell>
                  <TableCell>At</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {roleAudit.length === 0 ? (
                  <TableRow><TableCell colSpan={5}>No role changes yet.</TableCell></TableRow>
                ) : roleAudit.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>{a.targetUsername}</TableCell>
                    <TableCell>{a.fromRole ?? '-'}</TableCell>
                    <TableCell>{a.toRole}</TableCell>
                    <TableCell>{a.changedBy}</TableCell>
                    <TableCell>{new Date(a.changedAt).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Button size="small" variant="outlined" disabled={auditPage <= 0} onClick={() => setAuditPage((p) => Math.max(0, p - 1))}>Prev</Button>
              <Button size="small" variant="outlined" disabled={auditPage + 1 >= auditTotalPages} onClick={() => setAuditPage((p) => p + 1)}>Next</Button>
              <Typography variant="caption" sx={{ alignSelf: 'center' }}>Page {auditPage + 1} / {Math.max(auditTotalPages, 1)}</Typography>
            </Stack>
          </Paper>
        </Grid>
        <Grid item xs={12} lg={6}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Throughput trends (last 14 days)</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>TEU In</TableCell>
                  <TableCell>TEU Out</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {throughput.slice(0, 7).map((r) => (
                  <TableRow key={r.date}>
                    <TableCell>{r.date}</TableCell>
                    <TableCell>{r.teuIn}</TableCell>
                    <TableCell>{r.teuOut}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12} lg={6}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>User approvals</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Username</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Mapped client</TableCell>
                  <TableCell>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.filter((u) => !u.approved).length === 0 ? (
                  <TableRow><TableCell colSpan={4}>No pending approvals.</TableCell></TableRow>
                ) : users.filter((u) => !u.approved).map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>{u.username}</TableCell>
                    <TableCell>{u.role}</TableCell>
                    <TableCell>{u.operationsClientId ?? '-'}</TableCell>
                    <TableCell><Button size="small" variant="contained" onClick={() => approve(u.id)}>Approve</Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </Grid>
        <Grid item xs={12} lg={6}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Client-user mapping checks</Typography>
            <Box sx={{ mb: 1 }}>
              <Button
                variant="outlined"
                onClick={() =>
                  exportCsv(
                    'client-user-mapping-issues.csv',
                    ['Username', 'Role', 'Issue'],
                    mappingIssues.map((u) => [u.username, u.role, 'Missing operations client mapping'])
                  )
                }
              >
                Export CSV
              </Button>
            </Box>
              <TextField
                size="small"
                label="Search username"
                value={mappingSearch}
                onChange={(e) => {
                  setMappingSearch(e.target.value);
                  setMappingPage(0);
                }}
                sx={{ mt: 1 }}
              />
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Username</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Issue</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {mappingIssues.length === 0 ? (
                  <TableRow><TableCell colSpan={3}>No mapping issues.</TableCell></TableRow>
                ) : mappingIssues.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>{u.username}</TableCell>
                      <TableCell>{u.role}</TableCell>
                      <TableCell>Missing operations client mapping</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Button size="small" variant="outlined" disabled={mappingPage <= 0} onClick={() => setMappingPage((p) => Math.max(0, p - 1))}>Prev</Button>
              <Button size="small" variant="outlined" disabled={mappingPage + 1 >= mappingTotalPages} onClick={() => setMappingPage((p) => p + 1)}>Next</Button>
              <Typography variant="caption" sx={{ alignSelf: 'center' }}>Page {mappingPage + 1} / {Math.max(mappingTotalPages, 1)}</Typography>
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12} lg={6}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Cross-client KPIs</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Client</TableCell>
                  <TableCell>Containers</TableCell>
                  <TableCell>TEU</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {clientStats.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>{c.name}</TableCell>
                    <TableCell>{c.containerCount}</TableCell>
                    <TableCell>{c.teuCount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </Grid>
        <Grid item xs={12} lg={6}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Occupancy by zone</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Zone</TableCell>
                  <TableCell>Occupied</TableCell>
                  <TableCell>Total</TableCell>
                  <TableCell>%</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {Object.entries(governance.zoneOccupancy).map(([zone, z]) => {
                  const pct = z.total > 0 ? ((100 * z.occupied) / z.total).toFixed(1) : '0.0';
                  return (
                    <TableRow key={zone}>
                      <TableCell>{zone}</TableCell>
                      <TableCell>{z.occupied}</TableCell>
                      <TableCell>{z.total}</TableCell>
                      <TableCell>{pct}%</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Paper>
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Policy controls</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              type="number"
              label="Max dwell threshold (hours)"
              value={policy.maxDwellThresholdHours}
              onChange={(e) => setPolicy((p) => ({ ...p, maxDwellThresholdHours: Number(e.target.value) || 0 }))}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              type="number"
              label="Alert threshold (%)"
              value={policy.alertThresholdPercent}
              onChange={(e) => setPolicy((p) => ({ ...p, alertThresholdPercent: Number(e.target.value) || 0 }))}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              type="number"
              label="Blocked/Maintenance max slots"
              value={policy.blockedMaintenanceLimit}
              onChange={(e) => setPolicy((p) => ({ ...p, blockedMaintenanceLimit: Number(e.target.value) || 0 }))}
            />
          </Grid>
        </Grid>
        <Box sx={{ mt: 2 }}>
          <Button variant="contained" onClick={savePolicy}>Save policy controls</Button>
          {policy.updatedAt && (
            <Typography variant="caption" color="text.secondary" sx={{ ml: 2 }}>
              Updated: {new Date(policy.updatedAt).toLocaleString()}
            </Typography>
          )}
        </Box>
      </Paper>

      <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>Request status audit (workflow)</Typography>
        <Stack direction="row" spacing={1} sx={{ mb: 1 }} flexWrap="wrap">
          {Object.entries(governance.statusCounts).map(([k, v]) => (
            <Chip key={k} size="small" label={`${k}: ${v}`} />
          ))}
          {Object.keys(governance.statusCounts).length === 0 && <Typography variant="body2">No request logs yet.</Typography>}
        </Stack>
      </Paper>
    </>
  );
}
