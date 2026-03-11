import { Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { operationsApi } from '../api/client';
import type { ClientStatsDto } from '../api/client';

export function ClientStatsWidget() {
  const { t } = useTranslation();
  const [stats, setStats] = useState<ClientStatsDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    operationsApi
      .getClientsStats()
      .then(setStats)
      .catch(() => setStats([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 600, letterSpacing: '0.05em', mb: 2 }}>
        {t('clientStats.title')}
      </Typography>
      {loading ? (
        <Typography variant="body2" color="text.secondary">
          {t('common.loading')}
        </Typography>
      ) : stats.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
          {t('clientStats.noClientsOrLinked')}
        </Typography>
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>{t('clientStats.client')}</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">{t('clientStats.containers')}</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">{t('clientStats.teu')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {stats.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{c.name}</TableCell>
                  <TableCell align="right">{c.containerCount}</TableCell>
                  <TableCell align="right">{c.teuCount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Paper>
  );
}
