import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import serviceService from '../services/service.service';
import productService from '../services/product.service';
import bookingService, { type Booking, type BookingStatus } from '../services/booking.service';
import testimonialService from '../services/testimonial.service';
import promotionService, { type Promotion } from '../services/promotion.service';
import commentService, { type CommentItem } from '../services/comment.service';
import './Dashboard.css';

const DAY_MS = 24 * 60 * 60 * 1000;
const SOON_DAYS = 7;
const ACTIVE_BOOKING_STATUSES: BookingStatus[] = ['pending_payment', 'payment_review', 'confirmed'];

function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateOnly(value?: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || '');
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function daysFromToday(value?: string): number | null {
  const target = parseDateOnly(value);
  if (!target) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / DAY_MS);
}

function formatDateTime(value?: string, time?: string): string {
  if (!value) return '-';
  const date = parseDateOnly(value);
  const dateLabel = date
    ? date.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' })
    : value;
  return time ? `${dateLabel} · ${time}` : dateLabel;
}

interface NotificationState {
  pendingComments: CommentItem[];
  approveBookings: Booking[];
  dueSoonBookings: Booking[];
  pendingPaymentBookings: Booking[];
  expiringPromotions: Promotion[];
}

const EMPTY_NOTIFICATIONS: NotificationState = {
  pendingComments: [],
  approveBookings: [],
  dueSoonBookings: [],
  pendingPaymentBookings: [],
  expiringPromotions: [],
};

export default function Dashboard() {
  const { t } = useTranslation();
  const [stats, setStats] = useState({ services: 0, products: 0, bookings: 0, testimonials: 0, promotions: 0, pendingReviews: 0 });
  const [notifications, setNotifications] = useState<NotificationState>(EMPTY_NOTIFICATIONS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const now = new Date();
    const today = toLocalDateString(now);
    const limitDate = toLocalDateString(new Date(now.getTime() + SOON_DAYS * DAY_MS));

    Promise.all([
      serviceService.getAll().catch(() => ({ data: [] })),
      productService.getAll().catch(() => ({ data: [] })),
      bookingService.getStats().catch(() => ({ total: 0, byStatus: {}, pendingPaymentReview: 0 })),
      testimonialService.getAll().catch(() => ({ data: [] })),
      promotionService.getAll().catch(() => ({ data: [] })),
      commentService.getAll({ limit: 200, status: 'pending' }).catch(() => ({ data: [] })),
      bookingService.getAll({ limit: 200, status: 'payment_review' }).catch(() => ({ data: [] })),
      bookingService.getAll({ limit: 200, status: 'pending_payment' }).catch(() => ({ data: [] })),
      bookingService.getAll({ limit: 200, dateFrom: today, dateTo: limitDate }).catch(() => ({ data: [] })),
    ]).then(([s, p, b, te, pr, commentsRes, approveRes, unpaidRes, dueRes]) => {
      const promotions: Promotion[] = Array.isArray(pr?.data) ? pr.data as Promotion[] : [];
      const pendingComments = Array.isArray(commentsRes?.data) ? commentsRes.data : [];
      const approveBookings = Array.isArray(approveRes?.data) ? approveRes.data : [];
      const pendingPaymentBookings = Array.isArray(unpaidRes?.data)
        ? unpaidRes.data.filter(booking => booking.paymentStatus === 'unpaid')
        : [];
      const dueSoonBookings = (Array.isArray(dueRes?.data) ? dueRes.data : [])
        .filter(booking =>
          ACTIVE_BOOKING_STATUSES.includes(booking.status) &&
          booking.appointmentDate >= today &&
          booking.appointmentDate <= limitDate
        )
        .sort((a, b) =>
          `${a.appointmentDate} ${a.startTime}`.localeCompare(`${b.appointmentDate} ${b.startTime}`)
        );

      const inSevenDays = now.getTime() + SOON_DAYS * DAY_MS;
      const expiringPromotions = promotions
        .filter(promotion => {
          if (!promotion.isActive) return false;
          const end = new Date(promotion.endDate).getTime();
          return Number.isFinite(end) && end >= now.getTime() && end <= inSevenDays;
        })
        .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime());

      setStats({
        services: Array.isArray(s?.data) ? s.data.length : 0,
        products: Array.isArray(p?.data) ? p.data.length : 0,
        bookings: b?.total || 0,
        testimonials: Array.isArray(te?.data) ? te.data.length : 0,
        promotions: promotions.length,
        pendingReviews: b?.pendingPaymentReview || 0,
      });
      setNotifications({
        pendingComments,
        approveBookings,
        dueSoonBookings,
        pendingPaymentBookings,
        expiringPromotions,
      });
      setLoading(false);
    });
  }, []);

  const cards = [
    { label: t('Backoffice.Services'), value: stats.services, icon: 'fas fa-concierge-bell', route: '/services', color: 'purple' },
    { label: t('Backoffice.Products'), value: stats.products, icon: 'fas fa-box', route: '/products', color: 'green' },
    { label: t('Backoffice.Bookings'), value: stats.bookings, icon: 'fas fa-calendar-check', route: '/bookings', color: 'yellow' },
    { label: t('Backoffice.Testimonials'), value: stats.testimonials, icon: 'fas fa-quote-right', route: '/testimonials', color: 'blue' },
    { label: t('Backoffice.Promotions'), value: stats.promotions, icon: 'fas fa-tags', route: '/promotions', color: 'red' },
  ];

  const actions = [
    { label: t('Backoffice.EditContent'), icon: 'fas fa-file-alt', route: '/content', color: 'primary' },
    { label: t('Backoffice.AddService'), icon: 'fas fa-plus', route: '/services/new', color: 'success' },
    { label: t('Backoffice.ViewBookings'), icon: 'fas fa-calendar', route: '/bookings', color: 'warning' },
    { label: t('Backoffice.UploadMedia'), icon: 'fas fa-upload', route: '/media', color: 'info' },
  ];

  const bookingDueLabel = (booking: Booking) => {
    const days = daysFromToday(booking.appointmentDate);
    const dateTime = formatDateTime(booking.appointmentDate, booking.startTime);
    if (days === 0) return `${t('Backoffice.Today')} · ${dateTime}`;
    if (days === 1) return `${t('Backoffice.Tomorrow')} · ${dateTime}`;
    if (days !== null && days > 1) return `${dateTime} · ${t('Backoffice.InDays', { count: days })}`;
    return dateTime;
  };

  const notificationGroups = [
    {
      key: 'comments',
      title: t('Backoffice.NotifApproveComments'),
      icon: 'fas fa-comments',
      accent: 'purple',
      link: '/comments',
      count: notifications.pendingComments.length,
      items: notifications.pendingComments.slice(0, 4).map(comment => ({
        key: `comment-${comment.id}`,
        title: comment.name,
        subtitle: comment.content.length > 90 ? `${comment.content.slice(0, 90)}...` : comment.content,
        meta: new Date(comment.createdAt).toLocaleDateString(),
        link: '/comments',
      })),
    },
    {
      key: 'approve-bookings',
      title: t('Backoffice.NotifApproveBookings'),
      icon: 'fas fa-calendar-check',
      accent: 'yellow',
      link: '/bookings',
      count: notifications.approveBookings.length,
      items: notifications.approveBookings.slice(0, 4).map(booking => ({
        key: `approve-booking-${booking.id}`,
        title: booking.clientName,
        subtitle: `${booking.serviceTitle} · ${booking.paymentAmount || booking.servicePrice || ''}`,
        meta: formatDateTime(booking.appointmentDate, booking.startTime),
        link: `/bookings/${booking.id}`,
      })),
    },
    {
      key: 'due-soon-bookings',
      title: t('Backoffice.NotifDueSoonBookings'),
      icon: 'fas fa-hourglass-half',
      accent: 'blue',
      link: '/bookings',
      count: notifications.dueSoonBookings.length,
      items: notifications.dueSoonBookings.slice(0, 4).map(booking => ({
        key: `due-booking-${booking.id}`,
        title: booking.clientName,
        subtitle: booking.serviceTitle,
        meta: bookingDueLabel(booking),
        link: `/bookings/${booking.id}`,
      })),
    },
    {
      key: 'pending-payment-bookings',
      title: t('Backoffice.NotifPendingPayments'),
      icon: 'fas fa-money-bill-wave',
      accent: 'red',
      link: '/bookings',
      count: notifications.pendingPaymentBookings.length,
      items: notifications.pendingPaymentBookings.slice(0, 4).map(booking => ({
        key: `unpaid-booking-${booking.id}`,
        title: booking.clientName,
        subtitle: `${booking.serviceTitle} · ${booking.servicePrice || booking.paymentAmount || ''}`,
        meta: formatDateTime(booking.appointmentDate, booking.startTime),
        link: `/bookings/${booking.id}`,
      })),
    },
    {
      key: 'expiring-promotions',
      title: t('Backoffice.NotifExpiringPromotions'),
      icon: 'fas fa-tags',
      accent: 'green',
      link: '/promotions',
      count: notifications.expiringPromotions.length,
      items: notifications.expiringPromotions.slice(0, 4).map(promotion => ({
        key: `promotion-${promotion.id}`,
        title: promotion.title,
        subtitle: `${promotion.code} · ${promotion.discountType === 'percentage' ? `${promotion.discountValue}%` : `$${promotion.discountValue}`}`,
        meta: `${t('Backoffice.NotifExpires')} ${new Date(promotion.endDate).toLocaleDateString()}`,
        link: `/promotions/${promotion.id}/edit`,
      })),
    },
  ];

  const totalNotifications = notificationGroups.reduce((total, group) => total + group.count, 0);

  return (
    <div className="dashboard">
      <h4 className="page-title">{t('Backoffice.Dashboard')}</h4>
      {loading ? (
        <div className="text-center py-5"><i className="fas fa-spinner fa-spin fa-2x" style={{ color: '#7122d0' }} /></div>
      ) : (
        <>
          {stats.pendingReviews > 0 && (
            <Link to="/bookings" className="alert alert-success d-flex justify-content-between align-items-center" style={{ textDecoration: 'none' }}>
              <span>
                <i className="fas fa-money-check-alt" /> {t('Backoffice.PendingReviewsBanner', { count: stats.pendingReviews })}
              </span>
              <span className="badge badge-pending">{stats.pendingReviews}</span>
            </Link>
          )}
          <div className="stats-grid">
            {cards.map(c => (
              <Link key={c.route + c.label} to={c.route} className={`stat-card stat-${c.color}`}>
                <i className={`${c.icon} stat-icon`} />
                <h3>{c.value}</h3>
                <small>{c.label}</small>
              </Link>
            ))}
          </div>

          <section className="dashboard-notifications">
            <div className="notifications-heading">
              <h5 className="section-title">
                <i className="fas fa-bell" /> {t('Backoffice.Notifications')}
              </h5>
              <span className={`notifications-total ${totalNotifications > 0 ? 'has-items' : ''}`}>
                {totalNotifications}
              </span>
            </div>
            <div className="notifications-grid">
              {notificationGroups.map(group => (
                <div key={group.key} className={`notification-group accent-${group.accent} ${group.count === 0 ? 'is-empty' : ''}`}>
                  <div className="notification-group-head">
                    <span className="notification-group-icon"><i className={group.icon} /></span>
                    <h6>{group.title}</h6>
                    <span className="notification-count">{group.count}</span>
                  </div>
                  <div className="notification-list">
                    {group.items.length > 0 ? (
                      group.items.map(item => (
                        <Link key={item.key} to={item.link} className="notification-item">
                          <div className="notification-item-text">
                            <strong>{item.title}</strong>
                            <span>{item.subtitle}</span>
                            <small>{item.meta}</small>
                          </div>
                          <i className="fas fa-chevron-right" />
                        </Link>
                      ))
                    ) : (
                      <div className="notification-empty">
                        <i className="fas fa-check-circle" /> {t('Backoffice.NotifNone')}
                      </div>
                    )}
                    {group.count > group.items.length && (
                      <div className="notification-more-count">
                        +{group.count - group.items.length} {t('Backoffice.NotifMore')}
                      </div>
                    )}
                  </div>
                  <Link to={group.link} className="notification-more">
                    {t('Backoffice.NotifViewAll')} <i className="fas fa-arrow-right" />
                  </Link>
                </div>
              ))}
            </div>
          </section>

          <h5 className="section-title">{t('Backoffice.QuickActions')}</h5>
          <div className="actions-grid">
            {actions.map(a => (
              <Link key={a.route} to={a.route} className={`btn btn-outline-${a.color} action-btn`}>
                <i className={a.icon} /> {a.label}
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
