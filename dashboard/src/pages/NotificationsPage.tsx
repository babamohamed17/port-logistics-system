import { Alert, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { getApiErrorMessage, operationsApi, type NotificationDto } from '../api/client';
import { PageHeader } from '../components/layout/PageHeader';

export function NotificationsPage() {
  const [items, setItems] = useState<NotificationDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try {
      const data = await operationsApi.getNotifications();
      setItems(data);
      window.dispatchEvent(new CustomEvent('notifications:unread-count', {
        detail: { count: data.filter((n) => !n.read).length },
      }));
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const unreadCount = useMemo(() => items.filter((n) => !n.read).length, [items]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('notifications:unread-count', { detail: { count: unreadCount } }));
  }, [unreadCount]);

  const markRead = async (id: number) => {
    try {
      await operationsApi.markNotificationRead(id);
      setSuccess('Notification marked as read.');
      await load();
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  const markAllRead = async () => {
    try {
      await operationsApi.markAllNotificationsRead();
      setSuccess('All notifications marked as read.');
      await load();
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader title="Notifications" subtitle="In-app alerts and status updates for your role." />
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>{success}</Alert>}

      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
          <Typography variant="body1">Unread: {unreadCount}</Typography>
          <Button variant="outlined" onClick={markAllRead} disabled={unreadCount === 0}>
            Mark all as read
          </Button>
        </Stack>
      </Paper>

      <Stack spacing={1.5}>
        {items.length === 0 && (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography>No notifications.</Typography>
          </Paper>
        )}
        {items.map((n) => (
          <Paper key={n.id} variant="outlined" sx={{ p: 2, borderLeft: n.read ? undefined : '4px solid', borderColor: n.read ? undefined : 'primary.main' }}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} justifyContent="space-between">
              <Stack spacing={0.5}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="subtitle1">{n.title}</Typography>
                  <Chip size="small" label={n.type} />
                  <Chip size="small" color={n.read ? 'default' : 'primary'} label={n.read ? 'Read' : 'Unread'} />
                </Stack>
                <Typography variant="body2">{n.message}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {n.eventAt ? new Date(n.eventAt).toLocaleString() : '-'}
                </Typography>
              </Stack>
              {!n.read && (
                <Button variant="contained" size="small" onClick={() => markRead(n.id)}>
                  Mark read
                </Button>
              )}
            </Stack>
          </Paper>
        ))}
      </Stack>
    </>
  );
}
