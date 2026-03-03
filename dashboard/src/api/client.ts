import { clearStoredAuth, getStoredToken } from './auth';

const API_BASE = ''; // use Vite proxy to gateway in dev

async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(options?.headers as Record<string, string>) };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  if (res.status === 401) {
    clearStoredAuth();
    window.dispatchEvent(new CustomEvent('auth:logout'));
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    const msg = (err as { message?: string }).message || res.statusText;
    const hint = res.status === 404
      ? ' Start the backend with: docker-compose up -d (from project root).'
      : '';
    throw new Error(msg + hint);
  }
  return res.json();
}

export const analyticsApi = {
  getDashboard: (days?: number) =>
    fetchApi<DashboardKpis>(`/api/analytics/dashboard${days != null ? `?days=${days}` : ''}`),
  getContainersInside: () => fetchApi<ContainersInsideKpi>('/api/analytics/kpis/containers-inside'),
  getDailyThroughput: (days = 30) =>
    fetchApi<DailyThroughputKpi[]>('/api/analytics/kpis/daily-throughput?days=' + days),
  getYardOccupancy: () => fetchApi<YardOccupancyKpi>('/api/analytics/kpis/yard-occupancy'),
  getVesselLoadFactor: () =>
    fetchApi<VesselLoadFactorKpi[]>('/api/analytics/kpis/vessel-load-factor'),
  getAverageDwellTime: () =>
    fetchApi<AverageDwellTimeKpi>('/api/analytics/kpis/average-dwell-time'),
};

export const planningApi = {
  getVesselSchedules: () =>
    fetchApi<VesselScheduleResponse[]>('/api/planning/vessel-schedules'),
};

export const operationsApi = {
  searchContainer: (containerNumber: string) =>
    fetchApi<ContainerTrackingResponse>(
      `/api/operations/containers/search?containerNumber=${encodeURIComponent(containerNumber)}`
    ),
};

// Types (match backend DTOs)
export interface ContainersInsideKpi {
  count: number;
  teu: number;
}
export interface DailyThroughputKpi {
  date: string;
  teuIn: number;
  teuOut: number;
}
export interface YardOccupancyKpi {
  totalSlots: number;
  occupiedSlots: number;
  occupancyRatePercent: number;
}
export interface VesselLoadFactorKpi {
  vesselId: number;
  vesselName: string;
  voyageNumber: string;
  containersLoaded: number;
  teuLoaded: number;
}
export interface AverageDwellTimeKpi {
  averageDwellTimeHours: number;
  containersMeasured: number;
}
export interface DashboardKpis {
  containersInside: ContainersInsideKpi;
  yardOccupancy: YardOccupancyKpi;
  averageDwellTime: AverageDwellTimeKpi;
  dailyThroughput: DailyThroughputKpi[];
  vesselLoadFactor: VesselLoadFactorKpi[];
}
export interface VesselScheduleResponse {
  id: number;
  vesselName: string;
  imoNumber: string;
  voyageNumber: string;
  plannedArrival: string;
  plannedDeparture: string;
  teuCapacity: number;
  berthId?: string;
  teuAssigned: number;
  loadPercentage: number;
  plannedLoads: { id: number; containerNumber: string; teu: number }[];
}
export interface ContainerTrackingResponse {
  containerId: number;
  containerNumber: string;
  size: string;
  type: string;
  status: string;
  currentSlotCode?: string;
  receivedAt?: string;
  gatedOutAt?: string;
  movements: {
    id: number;
    movementType: string;
    status: string;
    fromSlotCode?: string;
    toSlotCode?: string;
    completedAt?: string;
  }[];
}
