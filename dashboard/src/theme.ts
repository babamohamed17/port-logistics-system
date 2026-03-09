import { createTheme, type PaletteMode } from '@mui/material/styles';

const basePaletteDark = {
  primary: { main: '#ff9800' as const },
  secondary: { main: '#00bcd4' as const },
  background: { default: '#0d1117', paper: '#161b22' },
  success: { main: '#4caf50' as const },
  warning: { main: '#ff9800' as const },
  error: { main: '#f44336' as const },
  text: { primary: '#e6edf3', secondary: '#8b949e' },
};

const basePaletteLight = {
  ...basePaletteDark,
  background: { default: '#f5f5f5', paper: '#ffffff' },
  text: { primary: '#1a1a1a', secondary: '#666666' },
};

const defaultFont = '"JetBrains Mono", "Roboto Mono", "Consolas", monospace';
const defaultBodyFont = '"Segoe UI", sans-serif';
const arabicFont = '"Tajawal", "Inter", sans-serif';

export const industrialTheme = createTheme({
  palette: { mode: 'dark', ...basePaletteDark },
  typography: {
    fontFamily: defaultFont,
    h4: { fontWeight: 700, letterSpacing: '0.05em' },
    h5: { fontWeight: 600, letterSpacing: '0.03em' },
    h6: { fontWeight: 600 },
    body1: { fontFamily: defaultBodyFont },
    body2: { fontFamily: defaultBodyFont },
  },
  shape: { borderRadius: 4 },
  components: {
    MuiCard: {
      styleOverrides: {
        root: { backgroundImage: 'none', border: '1px solid #30363d' },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none', border: '1px solid #30363d' },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: { '&:hover': { backgroundColor: 'rgba(255, 152, 0, 0.08)' } },
      },
    },
  },
});

export type ThemeDirection = 'ltr' | 'rtl';

export function createAppTheme(
  mode: PaletteMode,
  direction: ThemeDirection,
  useArabicFont: boolean
) {
  const palette = mode === 'dark' ? basePaletteDark : basePaletteLight;
  const fontFamily = useArabicFont ? arabicFont : defaultFont;
  const bodyFont = useArabicFont ? arabicFont : defaultBodyFont;
  return createTheme({
    direction,
    palette: { mode, ...palette },
    typography: {
      fontFamily,
      h4: { fontWeight: 700, letterSpacing: '0.05em' },
      h5: { fontWeight: 600, letterSpacing: '0.03em' },
      h6: { fontWeight: 600 },
      body1: { fontFamily: bodyFont },
      body2: { fontFamily: bodyFont },
    },
    shape: { borderRadius: 4 },
    components: {
      MuiCard: {
        styleOverrides: {
          root: { backgroundImage: 'none', border: '1px solid #30363d' },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none', border: '1px solid #30363d' },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: { '&:hover': { backgroundColor: 'rgba(255, 152, 0, 0.08)' } },
        },
      },
    },
  });
}
