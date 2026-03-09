import {
  Box,
  Chip,
  Paper,
  Skeleton,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { analyticsApi } from '../api/client';

interface ActivityItem {
  id: string;
  type: string;
  description: string;
  containerNumber?: string;
  timestamp: string;
  status: string;
}

function useRecentActivity(): { items: ActivityItem[]; loading: boolean } {
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    analyticsApi
      .getDashboard(7)
      .then((d) => {
        if (cancelled) return;
        const feed: ActivityItem[] = [];
        const now = new Date();
        if (d.containersInside?.count != null && d.containersInside.count > 0) {
          feed.push({
            id: '1',
            type: 'TERMINAL_STATE',
            description: `${d.containersInside.count} containers in terminal (${d.containersInside.teu} TEU)`,
            timestamp: now.toISOString(),
            status: 'current',
          });
        }
        if (d.yardOccupancy?.totalSlots != null && d.yardOccupancy.totalSlots > 0) {
          feed.push({
            id: '2',
            type: 'YARD',
            description: `Yard occupancy ${d.yardOccupancy.occupancyRatePercent.toFixed(1)}% (${d.yardOccupancy.occupiedSlots}/${d.yardOccupancy.totalSlots} slots)`,
            timestamp: now.toISOString(),
            status: 'current',
          });
        }
        if (d.dailyThroughput?.length) {
          const last = d.dailyThroughput[d.dailyThroughput.length - 1];
          feed.push({
            id: '3',
            type: 'THROUGHPUT',
            description: `Throughput ${last.date}: ${last.teuIn} TEU in, ${last.teuOut} TEU out`,
            timestamp: last.date,
            status: 'completed',
          });
        }
        if (d.vesselLoadFactor?.length) {
          d.vesselLoadFactor.slice(0, 2).forEach((v, i) => {
            feed.push({
              id: `v-${i}`,
              type: 'VESSEL_LOAD',
              description: `${v.vesselName} — ${v.teuLoaded} TEU loaded`,
              containerNumber: undefined,
              timestamp: now.toISOString(),
              status: 'completed',
            });
          });
        }
        setItems(feed.length ? feed : [
          { id: 'empty-1', type: 'INFO', description: 'No recent activity data. Perform gate-in, gate-out, or load operations to see activity here.', timestamp: now.toISOString(), status: 'info' },
        ]);
      })
      .catch(() => {
        if (!cancelled) setItems([{
          id: 'err-1',
          type: 'ERROR',
          description: 'Could not load activity. Ensure you are logged in and the backend is running.',
          timestamp: new Date().toISOString(),
          status: 'error',
        }]);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  return { items, loading };
}

function ActivityFeedItem({ item }: { item: ActivityItem }) {
  const timeStr = new Date(item.timestamp).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
  const color = item.status === 'error' ? 'error' : item.status === 'info' ? 'default' : 'primary';

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 2,
        py: 1.5,
        borderBottom: '1px solid',
        borderColor: 'divider',
        '&:last-of-type': { borderBottom: 'none' },
      }}
    >
      <Chip
        label={item.type.replace(/_/g, ' ')}
        size="small"
        color={color as 'primary' | 'default' | 'error'}
        sx={{ fontFamily: 'monospace', flexShrink: 0 }}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2">{item.description}</Typography>
        {item.containerNumber && (
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
            {item.containerNumber}
          </Typography>
        )}
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
        {timeStr}
      </Typography>
    </Box>
  );
}

export function RecentOperationsPage() {
  const { items, loading } = useRecentActivity();

  return (
    <>
      <PageHeader
        title="Recent Operations"
        subtitle="Activity feed: terminal state, yard occupancy, throughput, and vessel loads"
      />
      <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
        <Typography variant="body2" color="text.secondary" sx={{ p: 2, pb: 0 }}>
          Derived from current analytics KPIs (dashboard data). For a full operations log, a dedicated recent-movements API can be integrated.
        </Typography>
        <Box sx={{ p: 2 }}>
          {loading ? (
            <>
              <Skeleton height={56} sx={{ mb: 1 }} />
              <Skeleton height={56} sx={{ mb: 1 }} />
              <Skeleton height={56} />
            </>
          ) : (
            items.map((item) => <ActivityFeedItem key={item.id} item={item} />)
          )}
        </Box>
      </Paper>
    </>
  );
}
