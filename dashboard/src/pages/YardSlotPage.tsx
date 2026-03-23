import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Paper,
  Skeleton,
  TextField,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader';
import { TerminalYardVisualization } from '../components/TerminalYardVisualization';
import { useAuth } from '../context/AuthContext';
import {
  analyticsApi,
  operationsApi,
  getApiErrorMessage,
  type YardOccupancyKpi,
  type CreateSlotRequest,
} from '../api/client';

const SLOT_STATUS_OPTIONS = ['FREE', 'BLOCKED', 'MAINTENANCE'] as const;

export function YardSlotPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const role = (user?.role ?? '').toUpperCase();
  const isClient = role === 'CLIENT';
  const [occupancy, setOccupancy] = useState<YardOccupancyKpi | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState<CreateSlotRequest>({
    slotCode: '',
    zone: '',
    stack: '',
    tier: 1,
    row: '',
    status: 'FREE',
  });
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    analyticsApi
      .getYardOccupancy()
      .then((d) => !cancelled && setOccupancy(d))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [refreshTrigger]);

  const openAdd = () => {
    setAddForm({
      slotCode: '',
      zone: '',
      stack: '',
      tier: 1,
      row: '',
      status: 'FREE',
    });
    setAddError(null);
    setAddOpen(true);
  };

  const handleCreateSlot = useCallback(() => {
    setAddLoading(true);
    setAddError(null);
    operationsApi
      .createYardSlot(addForm)
      .then(() => {
        setAddOpen(false);
        setRefreshTrigger((n) => n + 1);
      })
      .catch((e) => setAddError(getApiErrorMessage(e)))
      .finally(() => setAddLoading(false));
  }, [addForm]);

  return (
    <>
      <PageHeader
        title={t('yard.title')}
        subtitle={t('yard.subtitle')}
        action={
          !isClient ? (
            <Button variant="contained" onClick={openAdd} aria-label={t('yard.addSlot')}>
              {t('yard.addSlot')}
            </Button>
          ) : undefined
        }
      />
      {isClient && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {t('yard.clientScopedInfo')}
        </Alert>
      )}
      <Grid container spacing={2}>
        <Grid item xs={12} md={4}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: 1 }}>
              {t('yard.yardOccupancy')}
            </Typography>
            {loading ? (
              <Skeleton width={120} height={48} sx={{ mt: 1 }} />
            ) : occupancy ? (
              <>
                <Typography variant="h4" sx={{ fontFamily: 'monospace', color: 'primary.main', mt: 0.5 }}>
                  {occupancy.occupancyRatePercent.toFixed(1)}%
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {t('yard.occupiedTotal', { occupied: occupancy.occupiedSlots, total: occupancy.totalSlots })}
                </Typography>
              </>
            ) : null}
          </Paper>
        </Grid>
        <Grid item xs={12} md={8}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom sx={{ letterSpacing: '0.05em' }}>
              {t('yard.terminalGrid')}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {t('yard.gridLegend')}
            </Typography>
            <TerminalYardVisualization
              refreshTrigger={refreshTrigger}
              onSlotUpdated={() => setRefreshTrigger((n) => n + 1)}
            />
          </Paper>
        </Grid>
      </Grid>

      <Dialog open={addOpen} onClose={() => !addLoading && setAddOpen(false)} maxWidth="sm" fullWidth PaperProps={{ variant: 'outlined' }}>
        <DialogTitle>{t('yard.addSlot')}</DialogTitle>
        <DialogContent>
          {addError && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setAddError(null)}>
              {addError}
            </Alert>
          )}
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label={t('yard.slotCode')}
                value={addForm.slotCode}
                onChange={(e) => setAddForm((f) => ({ ...f, slotCode: e.target.value }))}
                required
                size="small"
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                fullWidth
                label={t('yard.zone')}
                value={addForm.zone}
                onChange={(e) => setAddForm((f) => ({ ...f, zone: e.target.value }))}
                required
                size="small"
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                fullWidth
                label={t('yard.stack')}
                value={addForm.stack}
                onChange={(e) => setAddForm((f) => ({ ...f, stack: e.target.value }))}
                required
                size="small"
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                fullWidth
                type="number"
                label={t('yard.tier')}
                value={addForm.tier}
                onChange={(e) => setAddForm((f) => ({ ...f, tier: parseInt(e.target.value, 10) || 1 }))}
                inputProps={{ min: 1 }}
                size="small"
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                fullWidth
                label={t('yard.row')}
                value={addForm.row}
                onChange={(e) => setAddForm((f) => ({ ...f, row: e.target.value }))}
                required
                size="small"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                select
                SelectProps={{ native: true }}
                label={t('yard.status')}
                value={addForm.status ?? 'FREE'}
                onChange={(e) => setAddForm((f) => ({ ...f, status: e.target.value }))}
                size="small"
              >
                {SLOT_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {t(`yard.${s.toLowerCase()}`)}
                  </option>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddOpen(false)} disabled={addLoading}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="contained"
            onClick={handleCreateSlot}
            disabled={addLoading || !addForm.slotCode.trim() || !addForm.zone.trim() || !addForm.stack.trim() || !addForm.row.trim()}
          >
            {addLoading ? t('common.loading') : t('common.create')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
