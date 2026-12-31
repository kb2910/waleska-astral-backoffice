import api from './api';

export type AstrologyEventType = 'solar-return' | 'lunar-return' | 'natal-hour';

export interface AstrologyReminderEvent {
  type: AstrologyEventType;
  eventAt: string;
  daysUntil: number;
  hoursUntil: number;
  isToday: boolean;
  userId: number;
  clientName: string;
  email: string;
  phone?: string;
  birthDate: string;
  birthTime: string;
  birthCountry?: string;
  birthCity?: string;
  sunSign: string;
  age: number | null;
}

export interface AstrologyRemindersResponse {
  now: string;
  days: number;
  totalClients: number;
  events: AstrologyReminderEvent[];
}

class ReminderService {
  async getAstrological(days = 30) {
    const { data } = await api.get<AstrologyRemindersResponse>('/reminders/astrological', {
      params: { days },
    });
    return data;
  }
}

export default new ReminderService();
