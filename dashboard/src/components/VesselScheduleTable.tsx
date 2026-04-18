import {
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { planningApi, type VesselScheduleResponse } from '../api/client';

const ROWS_PER_PAGE_OPTIONS = [5, 10, 25, 50];

interface VesselScheduleTableProps {
  refreshKey?: number;
  onAssign?: (scheduleId: number) => void;
  onUnassign?: (scheduleId: number) => void;
  onEdit?: (scheduleId: number) => void;
  onDelete?: (scheduleId: number) => void;
}

export function VesselScheduleTable({ refreshKey = 0, onAssign, onUnassign, onEdit, onDelete }: VesselScheduleTableProps) {
  const { t } = useTranslation();
  const [schedules, setSchedules] = useState<VesselScheduleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    planningApi
      .getVesselSchedules()
      .then((d) => !cancelled && setSchedules(d))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [refreshKey]);

  useEffect(() => {
    setPage(0);
  }, [schedules.length]);

  const formatDate = (s: string) =>
    s ? new Date(s).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '—';

  const paginated = schedules.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const handleChangePage = (_: unknown, newPage: number) => setPage(newPage);
  const handleChangeRowsPerPage = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(e.target.value, 10));
    setPage(0);
  };

  const hasActions = !!(onAssign || onUnassign || onEdit || onDelete);

  return (
    <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
      <Typography variant="h6" sx={{ p: 2, letterSpacing: '0.05em' }}>
        {t('vesselScheduleTable.title')}
      </Typography>
      <TableContainer sx={{ maxHeight: 400 }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }}>{t('vesselScheduleTable.vessel')}</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }}>{t('vesselScheduleTable.voyage')}</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }}>{t('vesselScheduleTable.arrival')}</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }}>{t('vesselScheduleTable.departure')}</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }} align="right">
                {t('vesselScheduleTable.load')}
              </TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }} align="right">
                {t('vesselScheduleTable.teu')}
              </TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }} align="right">
                {t('vesselScheduleTable.operationalEta')}
              </TableCell>
              {hasActions && (
                <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }}>{t('vesselScheduleTable.actions')}</TableCell>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={hasActions ? 8 : 7}>Loading...</TableCell>
              </TableRow>
            ) : paginated.length === 0 ? (
              <TableRow>
                <TableCell colSpan={hasActions ? 8 : 7}>
                  {schedules.length === 0 ? t('vesselScheduleTable.noSchedules') : t('common.noData')}
                </TableCell>
              </TableRow>
            ) : (
              paginated.map((s) => (
                <TableRow key={s.id}>
                  <TableCell sx={{ fontFamily: 'monospace' }}>{s.vesselName}</TableCell>
                  <TableCell>{s.voyageNumber}</TableCell>
                  <TableCell>{formatDate(s.plannedArrival)}</TableCell>
                  <TableCell>{formatDate(s.plannedDeparture)}</TableCell>
                  <TableCell align="right">
                    <Typography
                      component="span"
                      sx={{
                        fontFamily: 'monospace',
                        color: s.loadPercentage > 90 ? 'success.main' : 'primary.main',
                      }}
                    >
                      {s.loadPercentage.toFixed(1)}%
                    </Typography>
                  </TableCell>
                  <TableCell align="right" sx={{ fontFamily: 'monospace' }}>
                    {s.teuAssigned} / {s.teuCapacity}
                  </TableCell>
                  <TableCell align="right" sx={{ fontFamily: 'monospace' }}>
                    {s.etaPredictedHours != null
                      ? `${s.etaPredictedHours.toFixed(2)} h${s.etaSource ? ` (${s.etaSource})` : ''}`
                      : t('vessels.etaUnavailable')}
                  </TableCell>
                  {hasActions && (
                    <TableCell>
                      {onEdit && (
                        <Button size="small" variant="outlined" onClick={() => onEdit(s.id)} sx={{ mr: 1, mb: 0.5 }}>
                          {t('common.edit')}
                        </Button>
                      )}
                      {onDelete && (
                        <Button size="small" variant="outlined" color="error" onClick={() => onDelete(s.id)} sx={{ mr: 1, mb: 0.5 }}>
                          {t('common.delete')}
                        </Button>
                      )}
                      {onAssign && (
                        <Button size="small" variant="outlined" onClick={() => onAssign(s.id)} sx={{ mr: 1, mb: 0.5 }}>
                          {t('vessels.assign')}
                        </Button>
                      )}
                      {onUnassign && (
                        <Button size="small" variant="outlined" color="secondary" onClick={() => onUnassign(s.id)} sx={{ mb: 0.5 }}>
                          {t('vessels.unassign')}
                        </Button>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {!loading && schedules.length > 0 && (
        <TablePagination
          component="div"
          count={schedules.length}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
          labelRowsPerPage="Rows:"
        />
      )}
    </Paper>
  );
}
