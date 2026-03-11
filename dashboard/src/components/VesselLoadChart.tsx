import { Paper, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsApi, type VesselLoadFactorKpi } from '../api/client';
import { useOperationsEvents } from '../context/OperationsEventContext';

export function VesselLoadChart() {
  const { t } = useTranslation();
  const { lastEventAt } = useOperationsEvents();
  const [data, setData] = useState<VesselLoadFactorKpi[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    analyticsApi
      .getVesselLoadFactor()
      .then((d) => !cancelled && setData(d))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [lastEventAt]);

  const chartData = data.map((v) => ({
    name: v.vesselName.length > 12 ? v.vesselName.slice(0, 10) + '…' : v.vesselName,
    fullName: v.vesselName,
    teu: v.teuLoaded,
    containers: v.containersLoaded,
  }));

  return (
    <Paper variant="outlined" sx={{ p: 2, height: 280 }}>
      <Typography variant="h6" gutterBottom sx={{ letterSpacing: '0.05em' }}>
        {t('vesselLoadChart.title')}
      </Typography>
      {loading ? (
        <Typography color="text.secondary">{t('common.loading')}</Typography>
      ) : chartData.length === 0 ? (
        <Typography color="text.secondary">{t('vessels.noVessels')}</Typography>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#30363d" />
            <XAxis dataKey="name" tick={{ fill: '#8b949e', fontSize: 10 }} />
            <YAxis tick={{ fill: '#8b949e', fontSize: 11 }} />
            <Tooltip
              contentStyle={{ backgroundColor: '#161b22', border: '1px solid #30363d' }}
              labelFormatter={(_, payload) => payload[0]?.payload?.fullName}
              formatter={(value: number) => [`${value} TEU`, 'TEU loaded']}
            />
            <Bar dataKey="teu" fill="#ff9800" name="TEU loaded" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </Paper>
  );
}
