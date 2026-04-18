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
  if (res.status === 204) return undefined as T;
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
  deleteVesselSchedule: (id: number) =>
    fetchApi<void>(`/api/planning/vessel-schedules/${id}`, { method: 'DELETE' }),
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
  createYardSlot: (body: CreateSlotRequest) =>
    fetchApi<YardSlotResponse>('/api/operations/yard-slots', { method: 'POST', body: JSON.stringify(body) }),
  updateYardSlotStatus: (id: number, body: UpdateSlotStatusRequest) =>
    fetchApi<YardSlotResponse>(`/api/operations/yard-slots/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteYardSlot: (id: number) =>
    fetchApi<void>(`/api/operations/yard-slots/${id}`, { method: 'DELETE' }),
  getVessels: () => fetchApi<VesselListItemResponse[]>('/api/operations/vessels'),
  getVessel: (id: number) => fetchApi<VesselDetailResponse>(`/api/operations/vessels/${id}`),
  createVessel: (body: VesselRequest) =>
    fetchApi<VesselListItemResponse>('/api/operations/vessels', { method: 'POST', body: JSON.stringify(body) }),
  updateVessel: (id: number, body: VesselRequest) =>
    fetchApi<VesselListItemResponse>(`/api/operations/vessels/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteVessel: (id: number) =>
    fetchApi<void>(`/api/operations/vessels/${id}`, { method: 'DELETE' }),
  gateIn: (body: GateInRequest) =>
    fetchApi<GateInResponse>('/api/operations/gate-in', { method: 'POST', body: JSON.stringify(body) }),
  gateOut: (body: GateOutRequest) =>
    fetchApi<GateOutResponse>('/api/operations/gate-out', { method: 'POST', body: JSON.stringify(body) }),
  assignContainerToVessel: (body: AssignContainerToVesselRequest) =>
    fetchApi<AssignContainerToVesselResponse>('/api/operations/assign-container-to-vessel', { method: 'POST', body: JSON.stringify(body) }),
  moveContainer: (body: MoveContainerRequest) =>
    fetchApi<MoveContainerResponse>('/api/operations/move-container', { method: 'POST', body: JSON.stringify(body) }),
  updateContainer: (containerNumber: string, body: UpdateContainerRequest) =>
    fetchApi<ContainerTrackingResponse>(
      `/api/operations/containers/${encodeURIComponent(containerNumber)}`,
      { method: 'PATCH', body: JSON.stringify(body) }
    ),
  deleteContainer: (containerNumber: string) =>
    fetchApi<void>(
      `/api/operations/containers/${encodeURIComponent(containerNumber)}`,
      { method: 'DELETE' }
    ),
  getMovements: (params: { from?: string; to?: string; type?: string; page?: number; size?: number }) => {
    const sp = new URLSearchParams();
    if (params.from) sp.set('from', params.from);
    if (params.to) sp.set('to', params.to);
    if (params.type) sp.set('type', params.type);
    sp.set('page', String(params.page ?? 0));
    sp.set('size', String(params.size ?? 50));
    return fetchApi<MovementsPageResponse>(`/api/operations/movements?${sp.toString()}`);
  },
  getClients: () => fetchApi<ClientResponse[]>('/api/operations/clients'),
  getClientsStats: () => fetchApi<ClientStatsDto[]>('/api/operations/clients/stats'),
  getClient: (id: number) => fetchApi<ClientResponse>(`/api/operations/clients/${id}`),
  createClient: (body: ClientRequest) =>
    fetchApi<ClientResponse>('/api/operations/clients', { method: 'POST', body: JSON.stringify(body) }),
  updateClient: (id: number, body: ClientRequest) =>
    fetchApi<ClientResponse>(`/api/operations/clients/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteClient: (id: number) =>
    fetchApi<void>(`/api/operations/clients/${id}`, { method: 'DELETE' }),
  getClientAlerts: () =>
    fetchApi<ClientAlertDto[]>('/api/operations/client/alerts'),
  createClientRequest: (body: CreateClientRequestPayload) =>
    fetchApi<ClientRequestDto>('/api/operations/client/requests', { method: 'POST', body: JSON.stringify(body) }),
  getClientRequests: () =>
    fetchApi<ClientRequestDto[]>('/api/operations/client/requests'),
  getClientRequest: (id: number) =>
    fetchApi<ClientRequestDto>(`/api/operations/client/requests/${id}`),
  cancelClientRequest: (id: number) =>
    fetchApi<ClientRequestDto>(`/api/operations/client/requests/${id}`, { method: 'DELETE' }),
  getAgentRequests: () =>
    fetchApi<ClientRequestDto[]>('/api/operations/agent/requests'),
  updateAgentRequestStatus: (id: number, body: UpdateClientRequestStatusPayload) =>
    fetchApi<ClientRequestDto>(`/api/operations/agent/requests/${id}/status`, { method: 'PATCH', body: JSON.stringify(body) }),
  getFailedOrBlockedOperations: () =>
    fetchApi<AgentOperationIssueDto[]>('/api/operations/agent/operations/issues'),
  getOverdueContainers: () =>
    fetchApi<OverdueContainerDto[]>('/api/operations/agent/operations/overdue'),
  getBulkRelocateSuggestions: () =>
    fetchApi<BulkRelocateSuggestionDto[]>('/api/operations/agent/operations/relocate-suggestions'),
  bulkAssignVessel: (body: BulkAssignVesselPayload) =>
    fetchApi<BulkAssignVesselResultDto>('/api/operations/agent/operations/bulk-assign-vessel', { method: 'POST', body: JSON.stringify(body) }),
  resolveSlotConflict: (body: ResolveSlotConflictPayload) =>
    fetchApi<void>('/api/operations/agent/exceptions/slot-conflict/resolve', { method: 'POST', body: JSON.stringify(body) }),
  resolveMissingClientLink: (body: ResolveMissingClientLinkPayload) =>
    fetchApi<void>('/api/operations/agent/exceptions/missing-client-link/resolve', { method: 'POST', body: JSON.stringify(body) }),
  resolveInvalidMovementState: (body: ResolveInvalidMovementStatePayload) =>
    fetchApi<void>('/api/operations/agent/exceptions/invalid-movement-state/resolve', { method: 'POST', body: JSON.stringify(body) }),
  getNotifications: () =>
    fetchApi<NotificationDto[]>('/api/operations/notifications'),
  markNotificationRead: (id: number) =>
    fetchApi<NotificationDto>(`/api/operations/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () =>
    fetchApi<void>('/api/operations/notifications/read-all', { method: 'PATCH' }),
  getGovernancePolicy: () =>
    fetchApi<GovernancePolicyDto>('/api/operations/admin/policies'),
  updateGovernancePolicy: (body: GovernancePolicyDto) =>
    fetchApi<GovernancePolicyDto>('/api/operations/admin/policies', { method: 'PUT', body: JSON.stringify(body) }),
  predictEta: (body: PredictEtaPayload) =>
    fetchApi<PredictEtaResponse>(
      '/api/operations/eta/predict-eta',
      { method: 'POST', body: JSON.stringify(body) }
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
  distanceKm: number;
  speedKmh: number;
  weather: string;
  traffic: string;
  etaPredictedHours?: number;
  etaConfidenceScore?: number;
  etaPredictedAt?: string;
  etaSource?: string;
  teuAssigned: number;
  loadPercentage: number;
  plannedLoads: { id: number; containerNumber: string; teu: number }[];
}
export interface ClientResponse {
  id: number;
  name: string;
  type: string;
  contact?: string;
  status: string;
  createdAt?: string;
}
export interface ClientStatsDto extends ClientResponse {
  containerCount: number;
  teuCount: number;
}
export interface ClientRequest {
  name: string;
  type?: string;
  contact?: string;
  status?: string;
}

export interface ContainerTrackingResponse {
  containerId: number;
  containerNumber: string;
  size: string;
  type: string;
  status: string;
  owner?: string;
  clientId?: number;
  clientName?: string;
  currentSlotCode?: string;
  receivedAt?: string;
  gatedOutAt?: string;
  lastEtaPredictedHours?: number;
  lastEtaConfidenceScore?: number;
  lastEtaPredictedAt?: string;
  movements: {
    id: number;
    movementType: string;
    status: string;
    fromSlotCode?: string;
    toSlotCode?: string;
    vesselName?: string;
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

export interface CreateSlotRequest {
  slotCode: string;
  zone: string;
  stack: string;
  tier: number;
  row: string;
  status?: string; // FREE, BLOCKED, MAINTENANCE
}

export interface UpdateSlotStatusRequest {
  status: string; // FREE, BLOCKED, MAINTENANCE
}

export interface VesselListItemResponse {
  id: number;
  vesselName: string;
  imoNumber: string;
  voyageNumber: string;
  status: string;
}

export interface VesselDetailResponse extends VesselListItemResponse {
  berthId?: string;
  eta?: string;
  ata?: string;
  etd?: string;
  atd?: string;
  lastEtaPredictedHours?: number;
  lastEtaConfidenceScore?: number;
  lastEtaPredictedAt?: string;
  lastEtaSource?: string;
}

export interface VesselRequest {
  vesselName: string;
  imoNumber: string;
  voyageNumber: string;
  berthId?: string;
  eta?: string;
  ata?: string;
  etd?: string;
  atd?: string;
  status?: string;
}

export interface GateInRequest {
  containerNumber: string;
  size?: string;
  type?: string;
  owner?: string;
  clientId?: number;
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
  etaAutoTriggered?: boolean;
  etaPredictedHours?: number;
  etaConfidenceScore?: number;
}

export interface VesselScheduleRequest {
  vesselName: string;
  imoNumber: string;
  voyageNumber: string;
  plannedArrival: string; // ISO
  plannedDeparture: string;
  teuCapacity: number;
  berthId?: string;
  distanceKm: number;
  speedKmh: number;
  weather: string;
  traffic: string;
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

export interface UpdateContainerRequest {
  type?: string;
  size?: string;
  owner?: string;
  clientId?: number;
  weightKg?: number;
}

export interface MovementListItemDto {
  id: number;
  containerNumber: string;
  movementType: string;
  status: string;
  fromSlotCode?: string;
  toSlotCode?: string;
  vesselName?: string;
  completedAt?: string;
}

export interface ClientAlertDto {
  code: string;
  severity: string;
  message: string;
  count: number;
  updatedAt?: string;
}

export interface CreateClientRequestPayload {
  requestType: 'PICKUP' | 'GATE_OUT';
  containerNumber?: string;
  reason?: string;
}

export interface ClientRequestHistoryItemDto {
  fromStatus?: string;
  toStatus: string;
  changedBy?: string;
  note?: string;
  changedAt: string;
}

export interface ClientRequestDto {
  id: number;
  requestType: string;
  status: string;
  containerNumber?: string;
  reason?: string;
  createdAt: string;
  updatedAt?: string;
  history: ClientRequestHistoryItemDto[];
}

export interface UpdateClientRequestStatusPayload {
  status: 'PENDING' | 'IN_PROGRESS' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
  note?: string;
}

export interface GovernancePolicyDto {
  maxDwellThresholdHours: number;
  alertThresholdPercent: number;
  blockedMaintenanceLimit: number;
  updatedAt?: string;
}

export interface AgentOperationIssueDto {
  type: string;
  severity: string;
  containerNumber?: string;
  reference?: string;
  details: string;
  suggestedAction?: string;
}

export interface OverdueContainerDto {
  containerId: number;
  containerNumber: string;
  status: string;
  receivedAt?: string;
  dwellHours: number;
  currentSlotCode?: string;
}

export interface BulkRelocateSuggestionDto {
  containerId: number;
  containerNumber: string;
  fromSlotCode: string;
  toSlotCode: string;
  reason: string;
}

export interface BulkAssignVesselPayload {
  vesselId: number;
  containerNumbers: string[];
}

export interface BulkAssignVesselResultDto {
  requested: number;
  assigned: number;
  failed: number;
  errors: string[];
}

export interface ResolveSlotConflictPayload {
  containerNumber: string;
  targetSlotCode: string;
}

export interface ResolveMissingClientLinkPayload {
  containerNumber: string;
  clientId: number;
}

export interface ResolveInvalidMovementStatePayload {
  movementId: number;
  targetStatus: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'FAILED';
}

export interface NotificationDto {
  id: number;
  type: string;
  title: string;
  message: string;
  read: boolean;
  eventAt?: string;
  readAt?: string;
  createdAt?: string;
}

export interface MovementsPageResponse {
  content: MovementListItemDto[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

/** Operations → AI ETA proxy; distance km, speed km/h; weather/traffic lowercase enums. */
export interface PredictEtaPayload {
  distance: number;
  speed: number;
  weather: string;
  traffic: string;
}

/** ETA in hours; confidence in [0, 1] (model agreement, not a percentage). */
export interface PredictEtaResponse {
  etaPredicted: number;
  confidenceScore: number;
}
