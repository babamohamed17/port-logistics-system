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
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { operationsApi, getApiErrorMessage } from '../api/client';
import type { ClientResponse, ClientRequest } from '../api/client';
import { PageHeader } from '../components/layout/PageHeader';

const emptyForm = (): ClientRequest => ({
  name: '',
  type: 'B2B',
  contact: '',
  status: 'ACTIVE',
});

export function ClientManagementPage() {
  const { t } = useTranslation();
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await operationsApi.getClients();
      setClients(list);
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  useEffect(() => {
    if (page > 0 && page * rowsPerPage >= clients.length) {
      setPage(Math.max(0, Math.ceil(clients.length / rowsPerPage) - 1));
    }
  }, [clients.length, page, rowsPerPage]);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError(null);
    setDialogOpen(true);
  };

  const openEdit = (c: ClientResponse) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      type: c.type || 'B2B',
      contact: c.contact ?? '',
      status: c.status || 'ACTIVE',
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const name = form.name.trim();
    if (!name) {
      setFormError(t('clients.nameRequired'));
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const body: ClientRequest = {
        name,
        type: form.type || 'B2B',
        contact: form.contact?.trim() || undefined,
        status: form.status || 'ACTIVE',
      };
      if (editingId) {
        await operationsApi.updateClient(editingId, body);
      } else {
        await operationsApi.createClient(body);
      }
      await loadClients();
      setDialogOpen(false);
    } catch (e) {
      setFormError(getApiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeleting(true);
    try {
      await operationsApi.deleteClient(id);
      setDeleteConfirmId(null);
      await loadClients();
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setDeleting(false);
    }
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
        title={t('clients.title')}
        subtitle={t('clients.subtitle')}
      />
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
        <Button variant="contained" onClick={openAdd}>
          {t('clients.addClient')}
        </Button>
      </Box>
      <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>ID</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{t('clients.name')}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{t('clients.type')}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{t('clients.contact')}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{t('clients.status')}</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">
                  {t('common.actions')}
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} sx={{ color: 'text.secondary', py: 4 }}>
                    {t('clients.loading')}
                  </TableCell>
                </TableRow>
              ) : clients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} sx={{ color: 'text.secondary', fontStyle: 'italic', py: 4 }}>
                    {t('clients.noClients')}
                  </TableCell>
                </TableRow>
              ) : (
                paginatedClients.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell sx={{ fontFamily: 'monospace' }}>{c.id}</TableCell>
                    <TableCell>{c.name}</TableCell>
                    <TableCell>{(c.type || '').replace('_', ' ')}</TableCell>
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
                        {t('common.edit')}
                      </Button>
                      {deleteConfirmId === c.id ? (
                        <>
                          <Button
                            size="small"
                            color="error"
                            onClick={() => handleDelete(c.id)}
                            disabled={deleting}
                          >
                            {t('common.confirm')}
                          </Button>
                          <Button size="small" onClick={() => setDeleteConfirmId(null)} disabled={deleting}>
                            {t('common.cancel')}
                          </Button>
                        </>
                      ) : (
                        <Button size="small" color="secondary" variant="outlined" onClick={() => setDeleteConfirmId(c.id)}>
                          {t('common.delete')}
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
            labelRowsPerPage={t('common.rowsPerPage')}
          />
        )}
      </Paper>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth PaperProps={{ variant: 'outlined' }}>
        <DialogTitle>{editingId ? t('clients.editClient') : t('clients.addClient')}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              label={t('clients.name')}
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
              size="small"
              fullWidth
              placeholder="e.g. ACME Shipping"
            />
            <FormControl size="small" fullWidth>
              <InputLabel>{t('clients.type')}</InputLabel>
              <Select
                value={form.type}
                label={t('clients.type')}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
              >
                <MenuItem value="SHIPPING_LINE">{t('clients.shippingLine')}</MenuItem>
                <MenuItem value="TRUCKING">{t('clients.trucking')}</MenuItem>
                <MenuItem value="B2B">{t('clients.b2b')}</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label={t('clients.contact')}
              value={form.contact ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, contact: e.target.value }))}
              size="small"
              fullWidth
              placeholder="contact@company.com"
            />
            <FormControl size="small" fullWidth>
              <InputLabel>{t('clients.status')}</InputLabel>
              <Select
                value={form.status}
                label={t('clients.status')}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                <MenuItem value="ACTIVE">{t('clients.active')}</MenuItem>
                <MenuItem value="INACTIVE">{t('clients.inactive')}</MenuItem>
              </Select>
            </FormControl>
            {formError && <Alert severity="error">{formError}</Alert>}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {editingId ? t('common.save') : t('common.add')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
