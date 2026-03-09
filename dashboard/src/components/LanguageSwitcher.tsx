import { Button, Menu, MenuItem } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { localeLabels, type Locale } from '../i18n';

export function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);
  const current = (i18n.language || 'en') as Locale;
  const resolved = current in localeLabels ? current : 'en';

  const handleOpen = (e: React.MouseEvent<HTMLElement>) => setAnchor(e.currentTarget);
  const handleClose = () => setAnchor(null);

  const handleSelect = (lng: Locale) => {
    i18n.changeLanguage(lng);
    handleClose();
  };

  return (
    <>
      <Button
        color="inherit"
        size="small"
        onClick={handleOpen}
        aria-haspopup="true"
        aria-controls={anchor ? 'lang-menu' : undefined}
        aria-expanded={!!anchor}
        sx={{
          minWidth: 48,
          fontFamily: resolved === 'ar' ? '"Tajawal", sans-serif' : 'inherit',
        }}
      >
        {localeLabels[resolved]}
      </Button>
      <Menu
        id="lang-menu"
        anchorEl={anchor}
        open={!!anchor}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {(Object.keys(localeLabels) as Locale[]).map((lng) => (
          <MenuItem
            key={lng}
            selected={lng === resolved}
            onClick={() => handleSelect(lng)}
            sx={{ fontFamily: lng === 'ar' ? '"Tajawal", sans-serif' : 'inherit' }}
          >
            {localeLabels[lng]}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
