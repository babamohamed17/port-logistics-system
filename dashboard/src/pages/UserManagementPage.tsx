import {
  Alert,
  Box,
  Button,
  Chip,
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
  TextField,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { createUser, listUsers, approveUser, deleteUser, updateUser } from '../api/auth';
import type { UserListItem, CreateUserRequest, UpdateUserRequest } from '../api/auth';
import { PageHeader } from '../components/layout/PageHeader';
import { operationsApi, type ClientResponse } from '../api/client';

const emptyForm = (): CreateUserRequest => ({
  username: '',
  password: '',
  role: 'AGENT',
  operationsClientId: null,
});

function roleLabel(role: string, t: (k: string) => string): string {
  switch (role?.toUpperCase()) {
    case 'ADMIN': return t('userManagement.roleAdmin');
    case 'AGENT': return t('userManagement.roleAgent');
    case 'CLIENT': return t('userManagement.roleClient');
    default: return role || '—';
  }
}

export function UserManagementPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const role = (user?.role ?? '').toUpperCase();
  const isAdmin = role === 'ADMIN';

  const [users, setUsers] = useState<UserListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number; username: string } | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editUser, setEditUser] = useState<UserListItem | null>(null);
  const [editForm, setEditForm] = useState<{ role: string; newPassword: string }>({ role: 'AGENT', newPassword: '' });
  const [editFormError, setEditFormError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [clients, setClients] = useState<ClientResponse[]>([]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listUsers();
      setUsers(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) return;
    loadUsers();
    operationsApi.getClients().then(setClients).catch(() => setClients([]));
  }, [isAuthenticated, isAdmin, loadUsers]);

  useEffect(() => {
    if (isAuthenticated && !isAdmin) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, isAdmin, navigate]);

  const openAdd = () => {
    setForm(emptyForm());
    setFormError(null);
    setDialogOpen(true);
  };

  const handleCreate = async () => {
    const username = form.username.trim();
    if (!username) {
      setFormError(t('userManagement.username') + ' is required');
      return;
    }
    if (!form.password || form.password.length < 4) {
      setFormError(t('userManagement.password') + ' min 4 characters');
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const body: CreateUserRequest = {
        username,
        password: form.password,
        role: form.role || 'AGENT',
        operationsClientId:
          (form.role || 'AGENT').toUpperCase() === 'CLIENT'
            ? (form.operationsClientId ?? null)
            : null,
      };
      await createUser(body);
      setSuccessMessage(t('userManagement.createSuccess'));
      setDialogOpen(false);
      await loadUsers();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Failed to create user');
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (id: number) => {
    setApprovingId(id);
    setError(null);
    try {
      await approveUser(id);
      setSuccessMessage(t('userManagement.approveSuccess'));
      await loadUsers();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to approve');
    } finally {
      setApprovingId(null);
    }
  };

  const handleDeleteConfirm = (u: UserListItem) => {
    setDeleteConfirm({ id: u.id, username: u.username });
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    const { id } = deleteConfirm;
    setDeletingId(id);
    setError(null);
    try {
      await deleteUser(id);
      setSuccessMessage(t('userManagement.deleteSuccess'));
      setDeleteConfirm(null);
      await loadUsers();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete user');
    } finally {
      setDeletingId(null);
    }
  };

  const openEdit = (u: UserListItem) => {
    setEditUser(u);
    const r = (u.role || 'AGENT').toUpperCase();
    const role = ['ADMIN', 'AGENT', 'CLIENT'].includes(r) ? r : 'AGENT';
    setEditForm({ role, newPassword: '' });
    setEditFormError(null);
    setEditOpen(true);
  };

  const handleUpdate = async () => {
    if (!editUser) return;
    const newPassword = editForm.newPassword.trim();
    if (newPassword.length > 0 && newPassword.length < 4) {
      setEditFormError(t('userManagement.passwordMin4'));
      return;
    }
    setEditFormError(null);
    setUpdatingId(editUser.id);
    try {
      const body: UpdateUserRequest = {
        role: editForm.role || 'AGENT',
        operationsClientId:
          (editForm.role || 'AGENT').toUpperCase() === 'CLIENT'
            ? (editUser.operationsClientId ?? null)
            : null,
        ...(newPassword ? { newPassword } : {}),
      };
      await updateUser(editUser.id, body);
      setSuccessMessage(t('userManagement.updateSuccess'));
      setEditOpen(false);
      setEditUser(null);
      await loadUsers();
    } catch (e) {
      setEditFormError(e instanceof Error ? e.message : 'Failed to update user');
    } finally {
      setUpdatingId(null);
    }
  };

  const isCurrentUser = (username: string) => user?.username?.toLowerCase() === username?.toLowerCase();

  if (!isAuthenticated) return null;
  if (!isAdmin) return null;

  return (
    <Box sx={{ p: 2 }}>
      <PageHeader
        title={t('userManagement.title')}
        subtitle={t('userManagement.subtitle')}
        action={
          <Button variant="contained" onClick={openAdd}>
            {t('userManagement.addUser')}
          </Button>
        }
      />
      {successMessage && (
        <Alert severity="success" onClose={() => setSuccessMessage(null)} sx={{ mb: 2 }}>
          {successMessage}
        </Alert>
      )}
      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {loading ? (
        <Typography color="text.secondary">{t('userManagement.loading')}</Typography>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{t('userManagement.username')}</TableCell>
                <TableCell>{t('userManagement.role')}</TableCell>
                <TableCell>{t('userManagement.status')}</TableCell>
                <TableCell align="right">{t('common.actions')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4}>{t('userManagement.noUsers')}</TableCell>
                </TableRow>
              ) : (
                users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>{u.username}</TableCell>
                    <TableCell>{roleLabel(u.role, t)}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={u.approved ? t('userManagement.approved') : t('userManagement.pending')}
                        color={u.approved ? 'success' : 'warning'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => openEdit(u)}
                        sx={{ mr: 0.5 }}
                      >
                        {t('common.edit')}
                      </Button>
                      {!u.approved && (
                        <Button
                          size="small"
                          variant="outlined"
                          disabled={approvingId === u.id}
                          onClick={() => handleApprove(u.id)}
                          sx={{ mr: 0.5 }}
                        >
                          {approvingId === u.id ? '…' : t('userManagement.approve')}
                        </Button>
                      )}
                      {!isCurrentUser(u.username) && (
                        <Button
                          size="small"
                          color="error"
                          variant="outlined"
                          disabled={deletingId === u.id}
                          onClick={() => handleDeleteConfirm(u)}
                          sx={{ ml: 0.5 }}
                        >
                          {deletingId === u.id ? '…' : t('common.delete')}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{t('userManagement.addUser')}</DialogTitle>
        <DialogContent>
          {formError && (
            <Alert severity="error" sx={{ mb: 1 }} onClose={() => setFormError(null)}>
              {formError}
            </Alert>
          )}
          <TextField
            autoFocus
            margin="dense"
            label={t('userManagement.username')}
            fullWidth
            value={form.username}
            onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
          />
          <TextField
            margin="dense"
            label={t('userManagement.password')}
            type="password"
            fullWidth
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          />
          <FormControl fullWidth margin="dense">
            <InputLabel>{t('userManagement.role')}</InputLabel>
            <Select
              value={form.role}
              label={t('userManagement.role')}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  role: e.target.value,
                  operationsClientId: e.target.value === 'CLIENT' ? f.operationsClientId ?? null : null,
                }))
              }
            >
              <MenuItem value="ADMIN">{t('userManagement.roleAdmin')}</MenuItem>
              <MenuItem value="AGENT">{t('userManagement.roleAgent')}</MenuItem>
              <MenuItem value="CLIENT">{t('userManagement.roleClient')}</MenuItem>
            </Select>
          </FormControl>
          {form.role === 'CLIENT' && (
            <FormControl fullWidth margin="dense">
              <InputLabel>{t('userManagement.linkedClient')}</InputLabel>
              <Select
                value={form.operationsClientId ?? ''}
                label={t('userManagement.linkedClient')}
                onChange={(e) => setForm((f) => ({ ...f, operationsClientId: e.target.value === '' ? null : Number(e.target.value) }))}
              >
                <MenuItem value="">
                  <em>{t('userManagement.noLinkedClient')}</em>
                </MenuItem>
                {clients.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>{t('common.cancel')}</Button>
          <Button onClick={handleCreate} variant="contained" disabled={saving}>
            {saving ? '…' : t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={editOpen} onClose={() => { setEditOpen(false); setEditUser(null); }} maxWidth="xs" fullWidth>
        <DialogTitle>{t('userManagement.editUser')}</DialogTitle>
        <DialogContent>
          {editFormError && (
            <Alert severity="error" sx={{ mb: 1 }} onClose={() => setEditFormError(null)}>
              {editFormError}
            </Alert>
          )}
          <TextField
            margin="dense"
            label={t('userManagement.username')}
            fullWidth
            value={editUser?.username ?? ''}
            disabled
            helperText={t('userManagement.usernameReadOnly')}
          />
          <FormControl fullWidth margin="dense">
            <InputLabel>{t('userManagement.role')}</InputLabel>
            <Select
              value={editForm.role}
              label={t('userManagement.role')}
              onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))}
            >
              <MenuItem value="ADMIN">{t('userManagement.roleAdmin')}</MenuItem>
              <MenuItem value="AGENT">{t('userManagement.roleAgent')}</MenuItem>
              <MenuItem value="CLIENT">{t('userManagement.roleClient')}</MenuItem>
            </Select>
          </FormControl>
          {editForm.role === 'CLIENT' && (
            <FormControl fullWidth margin="dense">
              <InputLabel>{t('userManagement.linkedClient')}</InputLabel>
              <Select
                value={editUser?.operationsClientId ?? ''}
                label={t('userManagement.linkedClient')}
                onChange={(e) =>
                  setEditUser((prev) =>
                    prev
                      ? {
                          ...prev,
                          operationsClientId: e.target.value === '' ? null : Number(e.target.value),
                        }
                      : prev
                  )
                }
              >
                <MenuItem value="">
                  <em>{t('userManagement.noLinkedClient')}</em>
                </MenuItem>
                {clients.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
          <TextField
            margin="dense"
            label={t('userManagement.newPassword')}
            type="password"
            fullWidth
            placeholder={t('userManagement.newPasswordPlaceholder')}
            value={editForm.newPassword}
            onChange={(e) => setEditForm((f) => ({ ...f, newPassword: e.target.value }))}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setEditOpen(false); setEditUser(null); }}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={handleUpdate} disabled={!!updatingId}>
            {updatingId ? '…' : t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{t('userManagement.deleteConfirmTitle')}</DialogTitle>
        <DialogContent>
          <Typography>
            {t('userManagement.deleteConfirmText', { username: deleteConfirm?.username ?? '' })}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirm(null)}>{t('common.cancel')}</Button>
          <Button color="error" variant="contained" onClick={handleDelete} disabled={!!deletingId}>
            {deletingId ? '…' : t('common.delete')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
