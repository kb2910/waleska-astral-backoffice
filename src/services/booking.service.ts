import api from './api';

export type BookingStatus =
  | 'pending_payment'
  | 'payment_review'
  | 'confirmed'
  | 'rejected'
  | 'cancelled'
  | 'completed'
  | 'no_show';

export type PaymentStatus = 'unpaid' | 'submitted' | 'verified' | 'rejected';

export interface Booking {
  id: number;
  userId?: number;
  serviceId?: number;
  serviceTitle: string;
  servicePrice?: string;
  promotionCode?: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  appointmentDate: string;
  startTime: string;
  endTime?: string;
  durationMinutes?: number;
  timezone?: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  paymentProofUrl?: string;
  paymentAmount?: string;
  meetingLink?: string;
  meetingProvider?: string;
  googleEventId?: string;
  notes?: string;
  adminNotes?: string;
  rejectionReason?: string;
  confirmationToken?: string;
  activeSlotKey?: string;
  approvedByUserId?: number;
  approvedAt?: string;
  rejectedAt?: string;
  cancelledAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BookingQuery {
  page?: number;
  limit?: number;
  status?: BookingStatus | '';
  paymentStatus?: PaymentStatus | '';
  serviceId?: number;
  dateFrom?: string;
  dateTo?: string;
  q?: string;
}

export interface PaginatedBookings {
  data: Booking[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface BookingStats {
  total: number;
  byStatus: Record<string, number>;
  pendingPaymentReview: number;
}

export interface ApproveBookingPayload {
  meetingLink?: string;
  createMeetEvent?: boolean;
  sendEmail?: boolean;
  adminNotes?: string;
}

export interface RejectBookingPayload {
  reason: string;
  sendEmail?: boolean;
}

export interface CancelBookingPayload {
  reason?: string;
  sendEmail?: boolean;
}

class BookingService {
  async getAll(params: BookingQuery = {}): Promise<PaginatedBookings> {
    const clean: Record<string, unknown> = { limit: 50, ...params };
    Object.keys(clean).forEach((key) => {
      const value = clean[key];
      if (value === '' || value === undefined || value === null) delete clean[key];
    });
    const { data } = await api.get('/bookings', { params: clean });
    return data as PaginatedBookings;
  }

  async getById(id: number): Promise<Booking> {
    const { data } = await api.get(`/bookings/${id}`);
    return data as Booking;
  }

  async update(id: number, payload: Partial<Booking>): Promise<Booking> {
    const { data } = await api.patch(`/bookings/${id}`, payload);
    return data as Booking;
  }

  async remove(id: number): Promise<void> {
    await api.delete(`/bookings/${id}`);
  }

  async getStats(): Promise<BookingStats> {
    const { data } = await api.get('/bookings/stats');
    return data as BookingStats;
  }

  async verifyPayment(id: number): Promise<Booking> {
    const { data } = await api.post(`/bookings/${id}/verify-payment`);
    return data as Booking;
  }

  async approve(id: number, payload: ApproveBookingPayload = {}): Promise<{ booking: Booking; meetingCreated: boolean; meetingLink?: string }> {
    const { data } = await api.post(`/bookings/${id}/approve`, payload);
    return data;
  }

  async reject(id: number, payload: RejectBookingPayload): Promise<Booking> {
    const { data } = await api.post(`/bookings/${id}/reject`, payload);
    return data as Booking;
  }

  async complete(id: number): Promise<Booking> {
    const { data } = await api.post(`/bookings/${id}/complete`);
    return data as Booking;
  }

  async cancel(id: number, payload: CancelBookingPayload = {}): Promise<Booking> {
    const { data } = await api.post(`/bookings/${id}/cancel`, payload);
    return data as Booking;
  }
}

export default new BookingService();
