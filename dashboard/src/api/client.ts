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

/** Turn any thrown API/network error into a single user-facing message. */
export function getApiErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'An unexpected error occurred. Please try again.';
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
  getVesselSchedule: (id: number) =>
    fetchApi<VesselScheduleResponse>(`/api/planning/vessel-schedules/${id}`),
  createVesselSchedule: (body: VesselScheduleRequest) =>
    fetchApi<VesselScheduleResponse>('/api/planning/vessel-schedules', { method: 'POST', body: JSON.stringify(body) }),
  updateVesselSchedule: (id: number, body: VesselScheduleRequest) =>
    fetchApi<VesselScheduleResponse>(`/api/planning/vessel-schedules/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  assignContainerToSchedule: (scheduleId: number, body: AssignContainerToScheduleRequest) =>
    fetchApi<AssignContainerToScheduleResponse>(`/api/planning/vessel-schedules/${scheduleId}/assign-container`, { method: 'POST', body: JSON.stringify(body) }),
  unassignContainer: (scheduleId: number, containerNumber: string) =>
    fetchApi<void>(`/api/planning/vessel-schedules/${scheduleId}/assignments/${encodeURIComponent(containerNumber)}`, { method: 'DELETE' }),
};

export const operationsApi = {
  searchContainer: (containerNumber: string) =>
    fetchApi<ContainerTrackingResponse>(
      `/api/operations/containers/search?containerNumber=${encodeURIComponent(containerNumber)}`
    ),
  getYardSlots: () => fetchApi<YardSlotResponse[]>('/api/operations/yard-slots'),
  getVessels: () => fetchApi<VesselListItemResponse[]>('/api/operations/vessels'),
  gateIn: (body: GateInRequest) =>
    fetchApi<GateInResponse>('/api/operations/gate-in', { method: 'POST', body: JSON.stringify(body) }),
  gateOut: (body: GateOutRequest) =>
    fetchApi<GateOutResponse>('/api/operations/gate-out', { method: 'POST', body: JSON.stringify(body) }),
  assignContainerToVessel: (body: AssignContainerToVesselRequest) =>
    fetchApi<AssignContainerToVesselResponse>('/api/operations/assign-container-to-vessel', { method: 'POST', body: JSON.stringify(body) }),
  moveContainer: (body: MoveContainerRequest) =>
    fetchApi<MoveContainerResponse>('/api/operations/move-container', { method: 'POST', body: JSON.stringify(body) }),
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

export interface YardSlotResponse {
  id: number;
  slotCode: string;
  zone: string;
  stack: string;
  tier: number;
  row: string;
  status: string; // FREE, OCCUPIED, BLOCKED, MAINTENANCE
  containerId?: number;
  containerNumber?: string;
  containerSize?: string;
  containerType?: string;
  containerStatus?: string;
}

export interface VesselListItemResponse {
  id: number;
  vesselName: string;
  imoNumber: string;
  voyageNumber: string;
  status: string;
}

export interface GateInRequest {
  containerNumber: string;
  size?: string;
  type?: string;
  targetSlotCode?: string;
}
export interface GateInResponse {
  movementId: number;
  containerId: number;
  containerNumber: string;
  containerStatus: string;
  slotCode?: string;
}

export interface GateOutRequest {
  containerNumber?: string;
  containerId?: number;
}
export interface GateOutResponse {
  movementId: number;
  containerId: number;
  containerNumber: string;
  containerStatus: string;
}

export interface AssignContainerToVesselRequest {
  containerNumber: string;
  vesselId: number;
  assignmentType: 'LOAD' | 'DISCHARGE';
}
export interface AssignContainerToVesselResponse {
  assignmentId: number;
  containerId: number;
  vesselId: number;
  assignmentType: string;
  status: string;
}

export interface VesselScheduleRequest {
  vesselName: string;
  imoNumber: string;
  voyageNumber: string;
  plannedArrival: string; // ISO
  plannedDeparture: string;
  teuCapacity: number;
  berthId?: string;
}

export interface AssignContainerToScheduleRequest {
  containerNumber: string;
  teu?: number;
  size?: string;
}
export interface AssignContainerToScheduleResponse {
  loadPercentage: number;
  teuAssigned: number;
  teuCapacity: number;
}

export type MoveContainerMovementType = 'RELOCATE' | 'LOAD' | 'DISCHARGE';
export interface MoveContainerRequest {
  containerId: number;
  movementType: MoveContainerMovementType;
  fromSlotId?: number;
  toSlotId?: number;
  vesselId?: number;
}
export interface MoveContainerResponse {
  movementId: number;
  containerId: number;
  containerNumber: string;
  movementType: string;
  movementStatus: string;
  containerStatus: string;
  fromSlotCode?: string;
  toSlotCode?: string;
}
