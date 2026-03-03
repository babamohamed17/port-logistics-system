import { createTheme } from '@mui/material/styles';

export const industrialTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#ff9800' },
    secondary: { main: '#00bcd4' },
    background: {
      default: '#0d1117',
      paper: '#161b22',
    },
    success: { main: '#4caf50' },
    warning: { main: '#ff9800' },
    error: { main: '#f44336' },
    text: {
      primary: '#e6edf3',
      secondary: '#8b949e',
    },
  },
  typography: {
    fontFamily: '"JetBrains Mono", "Roboto Mono", "Consolas", monospace',
    h4: { fontWeight: 700, letterSpacing: '0.05em' },
    h5: { fontWeight: 600, letterSpacing: '0.03em' },
    h6: { fontWeight: 600 },
    body1: { fontFamily: '"Segoe UI", sans-serif' },
    body2: { fontFamily: '"Segoe UI", sans-serif' },
  },
  shape: { borderRadius: 4 },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: '1px solid #30363d',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: '1px solid #30363d',
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: { '&:hover': { backgroundColor: 'rgba(255, 152, 0, 0.08)' } },
      },
    },
  },
});
