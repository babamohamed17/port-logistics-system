import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { createAppTheme } from '../theme';
import { useThemeMode } from '../context/ThemeModeContext';
import { isRtl } from '../i18n';

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const { mode } = useThemeMode();
  const { i18n } = useTranslation();
  const language = i18n.language;
  const direction = isRtl(language) ? 'rtl' : 'ltr';
  const useArabicFont = language === 'ar';

  const theme = useMemo(
    () => createAppTheme(mode, direction, useArabicFont),
    [mode, direction, useArabicFont]
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}
