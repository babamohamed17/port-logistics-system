import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { planningApi, type VesselScheduleResponse } from '../api/client';

export function VesselScheduleTable() {
  const [schedules, setSchedules] = useState<VesselScheduleResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    planningApi
      .getVesselSchedules()
      .then((d) => !cancelled && setSchedules(d))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  const formatDate = (s: string) =>
    s ? new Date(s).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '—';

  return (
    <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
      <Typography variant="h6" sx={{ p: 2, letterSpacing: '0.05em' }}>
        Vessel schedule
      </Typography>
      <TableContainer sx={{ maxHeight: 400 }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }}>Vessel</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }}>Voyage</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }}>Arrival</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }}>Departure</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }} align="right">
                Load
              </TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper' }} align="right">
                TEU
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6}>Loading...</TableCell>
              </TableRow>
            ) : schedules.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>No schedules</TableCell>
              </TableRow>
            ) : (
              schedules.map((s) => (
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
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
