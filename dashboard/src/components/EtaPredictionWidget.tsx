import {
  Alert,
  Box,
  Button,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { operationsApi, getApiErrorMessage } from '../api/client';
import { getStoredToken } from '../api/auth';

export function EtaPredictionWidget() {
  const { t } = useTranslation();
  const [distance, setDistance] = useState('1200');
  const [speed, setSpeed] = useState('30');
  const [weather, setWeather] = useState('calm');
  const [traffic, setTraffic] = useState('medium');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [eta, setEta] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);

  const loggedIn = Boolean(getStoredToken());

  const runPredict = () => {
    const d = Number(distance);
    const s = Number(speed);
    if (!Number.isFinite(d) || d <= 0 || !Number.isFinite(s) || s <= 0) {
      setError(t('dashboard.etaInvalidInput'));
      return;
    }
    setError(null);
    setLoading(true);
    setEta(null);
    setConfidence(null);
    setElapsedMs(null);
    const t0 = performance.now();
    operationsApi
      .predictEta({
        distance: d,
        speed: s,
        weather,
        traffic,
      })
      .then((res) => {
        setEta(res.etaPredicted);
        setConfidence(res.confidenceScore);
        setElapsedMs(Math.round(performance.now() - t0));
      })
      .catch((e) => setError(getApiErrorMessage(e)))
      .finally(() => setLoading(false));
  };

  return (
    <Paper sx={{ p: 2, height: '100%' }}>
      <Typography variant="subtitle1" fontWeight={600} gutterBottom>
        {t('dashboard.etaTitle')}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {t('dashboard.etaSubtitle')}
      </Typography>
      {!loggedIn && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {t('dashboard.loginRequired')}
        </Alert>
      )}
      <Stack spacing={1.5}>
        <TextField
          label={t('dashboard.distanceKm')}
          type="number"
          size="small"
          fullWidth
          value={distance}
          onChange={(e) => setDistance(e.target.value)}
          inputProps={{ min: 1, step: 1 }}
        />
        <TextField
          label={t('dashboard.speedKmh')}
          type="number"
          size="small"
          fullWidth
          value={speed}
          onChange={(e) => setSpeed(e.target.value)}
          inputProps={{ min: 1, step: 0.1 }}
        />
        <TextField
          select
          label={t('dashboard.weather')}
          size="small"
          fullWidth
          value={weather}
          onChange={(e) => setWeather(e.target.value)}
        >
          <MenuItem value="calm">{t('dashboard.weatherCalm')}</MenuItem>
          <MenuItem value="windy">{t('dashboard.weatherWindy')}</MenuItem>
          <MenuItem value="storm">{t('dashboard.weatherStorm')}</MenuItem>
        </TextField>
        <TextField
          select
          label={t('dashboard.traffic')}
          size="small"
          fullWidth
          value={traffic}
          onChange={(e) => setTraffic(e.target.value)}
        >
          <MenuItem value="low">{t('dashboard.trafficLow')}</MenuItem>
          <MenuItem value="medium">{t('dashboard.trafficMedium')}</MenuItem>
          <MenuItem value="high">{t('dashboard.trafficHigh')}</MenuItem>
        </TextField>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button
            size="small"
            variant="outlined"
            onClick={() => {
              setDistance('1200');
              setSpeed('30');
              setWeather('calm');
              setTraffic('medium');
            }}
          >
            {t('dashboard.demoCalm')}
          </Button>
          <Button
            size="small"
            variant="outlined"
            onClick={() => {
              setDistance('1200');
              setSpeed('30');
              setWeather('storm');
              setTraffic('high');
            }}
          >
            {t('dashboard.demoStorm')}
          </Button>
        </Stack>
        <Button variant="contained" onClick={runPredict} disabled={loading || !loggedIn}>
          {loading ? t('common.loading') : t('dashboard.predict')}
        </Button>
        {error && <Alert severity="error">{error}</Alert>}
        {eta != null && confidence != null && (
          <Box sx={{ pt: 1 }}>
            <Typography variant="body2">
              <strong>{t('dashboard.etaHours')}:</strong> {eta.toFixed(2)} h
            </Typography>
            <Typography variant="body2">
              <strong>{t('dashboard.confidence')}:</strong> {confidence.toFixed(4)} (0–1)
            </Typography>
            {elapsedMs != null && (
              <Typography variant="caption" color="text.secondary" display="block">
                {t('dashboard.responseMs')}: {elapsedMs} ms
              </Typography>
            )}
          </Box>
        )}
      </Stack>
    </Paper>
  );
}
