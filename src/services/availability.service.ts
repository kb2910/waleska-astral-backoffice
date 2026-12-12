import api from './api';

export interface AvailabilityRule {
  id?: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
  serviceId?: number | null;
  serviceCategory?: string | null;
  slotDurationMinutes: number;
  bufferMinutes: number;
  capacity: number;
  timezone?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BlockedSlot {
  id?: number;
  date: string;
  startTime?: string | null;
  endTime?: string | null;
  allDay: boolean;
  serviceId?: number | null;
  reason?: string;
  createdAt?: string;
}

export interface Paginated<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

class AvailabilityService {
  async getRules(params: { page?: number; limit?: number } = {}): Promise<Paginated<AvailabilityRule>> {
    const { data } = await api.get('/availability', { params: { limit: 200, ...params } });
    return data as Paginated<AvailabilityRule>;
  }

  async createRule(payload: Partial<AvailabilityRule>): Promise<AvailabilityRule> {
    const { data } = await api.post('/availability', payload);
    return data as AvailabilityRule;
  }

  async updateRule(id: number, payload: Partial<AvailabilityRule>): Promise<AvailabilityRule> {
    const { data } = await api.patch(`/availability/${id}`, payload);
    return data as AvailabilityRule;
  }

  async removeRule(id: number): Promise<void> {
    await api.delete(`/availability/${id}`);
  }

  async getBlockedSlots(params: { page?: number; limit?: number } = {}): Promise<Paginated<BlockedSlot>> {
    const { data } = await api.get('/blocked-slots', { params: { limit: 200, ...params } });
    return data as Paginated<BlockedSlot>;
  }

  async createBlockedSlot(payload: Partial<BlockedSlot>): Promise<BlockedSlot> {
    const { data } = await api.post('/blocked-slots', payload);
    return data as BlockedSlot;
  }

  async removeBlockedSlot(id: number): Promise<void> {
    await api.delete(`/blocked-slots/${id}`);
  }
}

export default new AvailabilityService();
