import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
  TableRow,
  TablePagination,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';

const STORAGE_KEY = 'port-logistics-clients';

export type ClientType = 'SHIPPING_LINE' | 'TRUCKING' | 'B2B';
export type ClientStatus = 'ACTIVE' | 'INACTIVE';

export interface Client {
  id: string;
  name: string;
  type: ClientType;
  contact: string;
  status: ClientStatus;
  createdAt: string;
}

function loadClients(): Client[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Client[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveClients(clients: Client[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(clients));
}

function nextId(clients: Client[]): string {
  const nums = clients.map((c) => parseInt(c.id, 10)).filter((n) => !Number.isNaN(n));
  return String((nums.length ? Math.max(...nums) : 0) + 1);
}

const emptyForm = (): Omit<Client, 'id' | 'createdAt'> => ({
  name: '',
  type: 'SHIPPING_LINE',
  contact: '',
  status: 'ACTIVE',
});

export function ClientManagementPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    setClients(loadClients());
  }, []);

  useEffect(() => {
    if (page > 0 && page * rowsPerPage >= clients.length) {
      setPage(Math.max(0, Math.ceil(clients.length / rowsPerPage) - 1));
    }
  }, [clients.length, page, rowsPerPage]);

  const persist = (next: Client[]) => {
    setClients(next);
    saveClients(next);
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError(null);
    setDialogOpen(true);
  };

  const openEdit = (c: Client) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      type: c.type,
      contact: c.contact,
      status: c.status,
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSave = () => {
    const name = form.name.trim();
    if (!name) {
      setFormError('Name is required.');
      return;
    }
    setFormError(null);
    if (editingId) {
      const next = clients.map((c) =>
        c.id === editingId
          ? { ...c, name, type: form.type, contact: form.contact.trim(), status: form.status }
          : c
      );
      persist(next);
    } else {
      const newClient: Client = {
        id: nextId(clients),
        ...form,
        name,
        contact: form.contact.trim(),
        createdAt: new Date().toISOString(),
      };
      persist([...clients, newClient]);
    }
    setDialogOpen(false);
  };

  const handleDelete = (id: string) => {
    persist(clients.filter((c) => c.id !== id));
    setDeleteConfirmId(null);
  };

  const paginatedClients = clients.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  const handleChangePage = (_: unknown, newPage: number) => setPage(newPage);
  const handleChangeRowsPerPage = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(e.target.value, 10));
    setPage(0);
  };

  return (
    <>
      <PageHeader
        title="Client Management"
        subtitle="Shipping lines, trucking companies, and B2B customers. Data is stored locally for demo."
      />
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
        <Button variant="contained" onClick={openAdd}>
          Add client
        </Button>
      </Box>
      <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>ID</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Contact</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {clients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} sx={{ color: 'text.secondary', fontStyle: 'italic', py: 4 }}>
                    No clients. Click &quot;Add client&quot; to create one.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedClients.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell sx={{ fontFamily: 'monospace' }}>{c.id}</TableCell>
                    <TableCell>{c.name}</TableCell>
                    <TableCell>{c.type.replace('_', ' ')}</TableCell>
                    <TableCell>{c.contact || '—'}</TableCell>
                    <TableCell>
                      <Typography
                        component="span"
                        sx={{
                          color: c.status === 'ACTIVE' ? 'success.main' : 'text.secondary',
                          fontWeight: 500,
                        }}
                      >
                        {c.status}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Button size="small" variant="outlined" onClick={() => openEdit(c)} sx={{ mr: 1 }}>
                        Edit
                      </Button>
                      {deleteConfirmId === c.id ? (
                        <>
                          <Button size="small" color="error" onClick={() => handleDelete(c.id)}>
                            Confirm
                          </Button>
                          <Button size="small" onClick={() => setDeleteConfirmId(null)}>
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button size="small" color="secondary" variant="outlined" onClick={() => setDeleteConfirmId(c.id)}>
                          Delete
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        {clients.length > 0 && (
          <TablePagination
            component="div"
            count={clients.length}
            page={page}
            onPageChange={handleChangePage}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            rowsPerPageOptions={[5, 10, 25, 50]}
            labelRowsPerPage="Rows:"
          />
        )}
      </Paper>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth PaperProps={{ variant: 'outlined' }}>
        <DialogTitle>{editingId ? 'Edit client' : 'Add client'}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
              size="small"
              fullWidth
              placeholder="e.g. ACME Shipping"
            />
            <FormControl size="small" fullWidth>
              <InputLabel>Type</InputLabel>
              <Select
                value={form.type}
                label="Type"
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value as ClientType }))}
              >
                <MenuItem value="SHIPPING_LINE">Shipping line</MenuItem>
                <MenuItem value="TRUCKING">Trucking</MenuItem>
                <MenuItem value="B2B">B2B</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="Contact (email or phone)"
              value={form.contact}
              onChange={(e) => setForm((p) => ({ ...p, contact: e.target.value }))}
              size="small"
              fullWidth
              placeholder="contact@company.com"
            />
            <FormControl size="small" fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={form.status}
                label="Status"
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as ClientStatus }))}
              >
                <MenuItem value="ACTIVE">Active</MenuItem>
                <MenuItem value="INACTIVE">Inactive</MenuItem>
              </Select>
            </FormControl>
            {formError && <Alert severity="error">{formError}</Alert>}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave}>
            {editingId ? 'Save' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
