import { Paper, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader';
import { ContainerSearch } from '../components/ContainerSearch';

export function ContainerManagementPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader
        title={t('containers.title')}
        subtitle={t('containers.subtitle')}
      />
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {t('containers.hint')}
        </Typography>
        <ContainerSearch />
      </Paper>
    </>
  );
}
