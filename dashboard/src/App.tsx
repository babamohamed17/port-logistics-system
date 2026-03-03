import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Box, Container, Typography } from '@mui/material';
import { industrialTheme } from './theme';
import { AuthProvider } from './context/AuthContext';
import { AuthHeader } from './components/AuthHeader';
import { KPICards } from './components/KPICards';
import { ThroughputChart } from './components/ThroughputChart';
import { VesselScheduleTable } from './components/VesselScheduleTable';
import { ContainerSearch } from './components/ContainerSearch';

function App() {
  return (
    <ThemeProvider theme={industrialTheme}>
      <CssBaseline />
      <AuthProvider>
      <Box
        sx={{
          minHeight: '100vh',
          bgcolor: 'background.default',
          pb: 4,
        }}
      >
        <Box
          component="header"
          sx={{
            py: 2,
            px: 2,
            borderBottom: '1px solid',
            borderColor: 'divider',
            mb: 3,
          }}
        >
          <Container maxWidth="xl" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography
                variant="h5"
                sx={{
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  letterSpacing: '0.15em',
                  color: 'primary.main',
                }}
              >
                PORT OPERATIONS — MONITORING
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Terminal KPIs · Throughput · Vessel schedule · Container tracking
              </Typography>
            </Box>
            <AuthHeader />
          </Container>
        </Box>

        <Container maxWidth="xl">
          <Box sx={{ mb: 3 }}>
            <KPICards />
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2, mb: 3 }}>
            <ThroughputChart />
            <ContainerSearch />
          </Box>

          <Box>
            <VesselScheduleTable />
          </Box>
        </Container>
      </Box>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
