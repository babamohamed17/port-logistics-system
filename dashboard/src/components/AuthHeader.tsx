import { useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homePathForRole } from '../utils/roleHome';

export function AuthHeader() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, login, register, logout } = useAuth();
  const [loginOpen, setLoginOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [registerRole, setRegisterRole] = useState<string>('AGENT');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setUsername('');
    setPassword('');
    setRegisterRole('AGENT');
    setError('');
    setLoading(false);
  };

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const u = await login(username, password);
      resetForm();
      setLoginOpen(false);
      if (location.pathname === '/' || location.pathname === '') {
        navigate(homePathForRole(u.role), { replace: true });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Login failed';
      setError(msg === 'Account pending approval' ? t('auth.pendingApproval') : msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setError('');
    setLoading(true);
    try {
      const u = await register(username, password, registerRole);
      resetForm();
      setRegisterOpen(false);
      if (location.pathname === '/' || location.pathname === '') {
        navigate(homePathForRole(u.role), { replace: true });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Registration failed';
      setError(msg === 'Account pending approval' ? t('auth.pendingApproval') : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {isAuthenticated && user ? (
          <>
            <Typography variant="body2" color="text.secondary">
              {t('auth.welcome', { username: user.username })}
            </Typography>
            <Button size="small" variant="outlined" color="inherit" onClick={logout}>
              {t('auth.logout')}
            </Button>
          </>
        ) : (
          <>
            <Button size="small" variant="outlined" onClick={() => { setLoginOpen(true); setRegisterOpen(false); resetForm(); }}>
              {t('auth.login')}
            </Button>
            <Button size="small" variant="contained" onClick={() => { setRegisterOpen(true); setLoginOpen(false); resetForm(); }}>
              {t('auth.register')}
            </Button>
          </>
        )}
      </Box>

      <Dialog open={loginOpen} onClose={() => { setLoginOpen(false); resetForm(); }} maxWidth="xs" fullWidth>
        <DialogTitle>{t('auth.login')}</DialogTitle>
        <DialogContent>
          {error && <Typography color="error" variant="body2" sx={{ mb: 1 }}>{error}</Typography>}
          <TextField
            autoFocus
            margin="dense"
            label={t('auth.username')}
            fullWidth
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <TextField
            margin="dense"
            label={t('auth.password')}
            type="password"
            fullWidth
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLoginOpen(false)}>{t('auth.cancel')}</Button>
          <Button onClick={handleLogin} variant="contained" disabled={!username || !password || loading}>
            {loading ? '…' : t('auth.login')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={registerOpen} onClose={() => { setRegisterOpen(false); resetForm(); }} maxWidth="xs" fullWidth>
        <DialogTitle>{t('auth.register')}</DialogTitle>
        <DialogContent>
          {error && <Typography color="error" variant="body2" sx={{ mb: 1 }}>{error}</Typography>}
          <TextField
            autoFocus
            margin="dense"
            label={t('auth.username')}
            fullWidth
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <TextField
            margin="dense"
            label={t('auth.password')}
            type="password"
            fullWidth
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <FormControl fullWidth margin="dense">
            <InputLabel>{t('auth.role')}</InputLabel>
            <Select
              value={registerRole}
              label={t('auth.role')}
              onChange={(e) => setRegisterRole(e.target.value)}
            >
              <MenuItem value="AGENT">{t('auth.roleAgent')}</MenuItem>
              <MenuItem value="CLIENT">{t('auth.roleClient')}</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRegisterOpen(false)}>{t('auth.cancel')}</Button>
          <Button onClick={handleRegister} variant="contained" disabled={!username || !password || loading}>
            {loading ? '…' : t('auth.register')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
