import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import bookingService, {
  type Booking,
  type BookingStats,
  type BookingStatus,
  type PaymentStatus,
} from '../services/booking.service';
import { getRouteMessage } from '../hooks/useEntityForm';
import './CrudPages.css';
import './Bookings.css';

const STATUS_FILTERS: { key: BookingStatus | 'all'; labelKey: string }[] = [
  { key: 'all', labelKey: 'Backoffice.All' },
  { key: 'pending_payment', labelKey: 'Backoffice.StatusPendingPayment' },
  { key: 'payment_review', labelKey: 'Backoffice.StatusPaymentReview' },
  { key: 'confirmed', labelKey: 'Backoffice.StatusConfirmed' },
  { key: 'completed', labelKey: 'Backoffice.StatusCompleted' },
  { key: 'rejected', labelKey: 'Backoffice.StatusRejected' },
  { key: 'cancelled', labelKey: 'Backoffice.StatusCancelled' },
  { key: 'no_show', labelKey: 'Backoffice.StatusNoShow' },
];

const PAYMENT_FILTERS: { key: PaymentStatus | 'all'; labelKey: string }[] = [
  { key: 'all', labelKey: 'Backoffice.All' },
  { key: 'unpaid', labelKey: 'Backoffice.PaymentUnpaid' },
  { key: 'submitted', labelKey: 'Backoffice.PaymentSubmitted' },
  { key: 'verified', labelKey: 'Backoffice.PaymentVerified' },
  { key: 'rejected', labelKey: 'Backoffice.PaymentRejected' },
];

export function statusBadgeClass(status: string): string {
  switch (status) {
    case 'pending_payment':
      return 'badge-pending';
    case 'payment_review':
      return 'badge-review';
    case 'confirmed':
      return 'badge-confirmed';
    case 'completed':
      return 'badge-completed';
    case 'rejected':
      return 'badge-rejected';
    case 'cancelled':
      return 'badge-cancelled';
    case 'no_show':
      return 'badge-no-show';
    default:
      return 'badge-inactive';
  }
}

export function paymentBadgeClass(status: string): string {
  switch (status) {
    case 'unpaid':
      return 'badge-inactive';
    case 'submitted':
      return 'badge-review';
    case 'verified':
      return 'badge-active';
    case 'rejected':
      return 'badge-rejected';
    default:
      return 'badge-inactive';
  }
}

export default function Bookings() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [items, setItems] = useState<Booking[]>([]);
  const [stats, setStats] = useState<BookingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<BookingStatus | 'all'>('all');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const message = getRouteMessage(location);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bookingService.getAll({
        limit: 200,
        status: status === 'all' ? undefined : status,
        paymentStatus: paymentStatus === 'all' ? undefined : paymentStatus,
        q: search.trim() || undefined,
      });
      setItems(Array.isArray(res?.data) ? res.data : []);
    } catch {
      setItems([]);
    }
    setLoading(false);
  }, [status, paymentStatus, search]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    bookingService.getStats().then(setStats).catch(() => setStats(null));
  }, [message]);

  const statusLabel = (value: string) => t(`Backoffice.Status${value.split('_').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join('')}`);

  return (
    <div>
      <div className="page-header">
        <h4>{t('Backoffice.Bookings')}</h4>
        <div className="content-header-actions">
          <button className="btn btn-outline-primary" onClick={() => navigate('/availability')}>
            <i className="fas fa-clock" /> {t('Backoffice.Availability')}
          </button>
          <button className="btn btn-outline-primary" onClick={() => navigate('/blocked-slots')}>
            <i className="fas fa-ban" /> {t('Backoffice.BlockedSlots')}
          </button>
        </div>
      </div>

      {stats && (
        <div className="booking-stats">
          <div className="booking-stat">
            <span className="booking-stat-value">{stats.total}</span>
            <span className="booking-stat-label">{t('Backoffice.TotalBookings')}</span>
          </div>
          <div className="booking-stat">
            <span className="booking-stat-value">{stats.byStatus?.pending_payment || 0}</span>
            <span className="booking-stat-label">{t('Backoffice.StatusPendingPayment')}</span>
          </div>
          <div className="booking-stat highlight">
            <span className="booking-stat-value">{stats.pendingPaymentReview}</span>
            <span className="booking-stat-label">{t('Backoffice.StatusPaymentReview')}</span>
          </div>
          <div className="booking-stat">
            <span className="booking-stat-value">{stats.byStatus?.confirmed || 0}</span>
            <span className="booking-stat-label">{t('Backoffice.StatusConfirmed')}</span>
          </div>
        </div>
      )}

      {message && (
        <div className={`alert ${message.startsWith(t('Backoffice.Error')) ? 'alert-danger' : 'alert-success'}`}>
          {message}
        </div>
      )}

      <div className="booking-filters">
        <div className="filter-bar">
          {STATUS_FILTERS.map(f => (
            <button
              key={f.key}
              className={`filter-btn ${status === f.key ? 'active' : ''}`}
              onClick={() => setStatus(f.key)}
            >
              {t(f.labelKey)}
            </button>
          ))}
        </div>

        <div className="booking-toolbar">
          <div className="search-wrapper booking-search">
            <i className="fas fa-search search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder={t('Backoffice.SearchBookings')}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-control booking-payment-filter"
            value={paymentStatus}
            onChange={e => setPaymentStatus(e.target.value as PaymentStatus | 'all')}
          >
            {PAYMENT_FILTERS.map(f => (
              <option key={f.key} value={f.key}>
                {f.key === 'all' ? t('Backoffice.AllPayments') : t(f.labelKey)}
              </option>
            ))}
          </select>
          <button className="btn btn-secondary" onClick={() => void load()}>
            <i className="fas fa-sync" /> {t('Backoffice.Refresh')}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-4">
          <i className="fas fa-spinner fa-spin fa-2x" style={{ color: '#7122d0' }} />
        </div>
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('Backoffice.ID')}</th>
                <th>{t('Backoffice.Client')}</th>
                <th>{t('Backoffice.Service')}</th>
                <th>{t('Backoffice.Date')}</th>
                <th>{t('Backoffice.Time')}</th>
                <th>{t('Backoffice.Status')}</th>
                <th>{t('Backoffice.Payment')}</th>
                <th>{t('Backoffice.Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id} className="clickable-row" onClick={() => navigate(`/bookings/${item.id}`)}>
                  <td>#{item.id}</td>
                  <td>
                    <div className="booking-client">
                      <strong>{item.clientName}</strong>
                      <small>{item.clientEmail}</small>
                    </div>
                  </td>
                  <td>{item.serviceTitle}</td>
                  <td>{item.appointmentDate}</td>
                  <td>{item.startTime}{item.endTime ? ` - ${item.endTime}` : ''}</td>
                  <td>
                    <span className={`badge ${statusBadgeClass(item.status)}`}>{statusLabel(item.status)}</span>
                  </td>
                  <td>
                    <span className={`badge ${paymentBadgeClass(item.paymentStatus)}`}>
                      {t(`Backoffice.Payment${item.paymentStatus.charAt(0).toUpperCase() + item.paymentStatus.slice(1)}`)}
                    </span>
                  </td>
                  <td className="actions-cell" onClick={e => e.stopPropagation()}>
                    <button
                      className="btn btn-sm btn-outline-primary"
                      title={t('Backoffice.View')}
                      onClick={() => navigate(`/bookings/${item.id}`)}
                    >
                      <i className="fas fa-eye" />
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center text-muted">
                    {t('Backoffice.NoBookings')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
