import { Paper, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsApi, type DailyThroughputKpi } from '../api/client';
import { useOperationsEvents } from '../context/OperationsEventContext';

export function ThroughputChart() {
  const { t } = useTranslation();
  const { lastEventAt } = useOperationsEvents();
  const [data, setData] = useState<DailyThroughputKpi[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    analyticsApi
      .getDailyThroughput(14)
      .then((d) => !cancelled && setData([...d].reverse()))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [lastEventAt]);

  const formatDate = (v: string) =>
    v ? new Date(v).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '';

  return (
    <Paper variant="outlined" sx={{ p: 2, height: 360 }}>
      <Typography variant="h6" gutterBottom sx={{ letterSpacing: '0.05em' }}>
        {t('throughputChart.title')}
      </Typography>
      {loading ? (
        <Typography color="text.secondary">{t('common.loading')}</Typography>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#30363d" />
            <XAxis
              dataKey="date"
              tick={{ fill: '#8b949e', fontSize: 11 }}
              tickFormatter={formatDate}
            />
            <YAxis tick={{ fill: '#8b949e', fontSize: 11 }} />
            <Tooltip
              contentStyle={{ backgroundColor: '#161b22', border: '1px solid #30363d' }}
              labelFormatter={(v) => new Date(v).toLocaleDateString()}
            />
            <Legend />
            <Bar dataKey="teuIn" name={t('throughputChart.teuIn')} fill="#4caf50" radius={[2, 2, 0, 0]} />
            <Bar dataKey="teuOut" name={t('throughputChart.teuOut')} fill="#ff9800" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </Paper>
  );
}
