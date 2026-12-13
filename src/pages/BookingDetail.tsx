import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import bookingService, { type Booking } from '../services/booking.service';
import { statusBadgeClass, paymentBadgeClass } from './Bookings';
import './CrudPages.css';
import './Bookings.css';

type ActionKind = 'approve' | 'reject' | 'cancel' | null;

const FINAL_STATUSES = ['rejected', 'cancelled', 'completed'];

function statusKey(status: string): string {
  return `Backoffice.Status${status.split('_').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join('')}`;
}

export default function BookingDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const numericId = id && /^\d+$/.test(id) ? Number(id) : null;

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [action, setAction] = useState<ActionKind>(null);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const [meetingLink, setMeetingLink] = useState('');
  const [createMeetEvent, setCreateMeetEvent] = useState(true);
  const [sendEmail, setSendEmail] = useState(true);
  const [adminNotes, setAdminNotes] = useState('');
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    if (!numericId) return;
    setLoading(true);
    try {
      const data = await bookingService.getById(numericId);
      setBooking(data);
      setMeetingLink(data.meetingLink || '');
      setAdminNotes(data.adminNotes || '');
    } catch (e: any) {
      setIsError(true);
      setMessage(`${t('Backoffice.Error')}: ${e?.response?.data?.message || e?.message || ''}`);
    }
    setLoading(false);
  }, [numericId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const notify = (text: string, error = false) => {
    setMessage(text);
    setIsError(error);
  };

  const run = async (fn: () => Promise<void>, successMessage: string) => {
    setBusy(true);
    try {
      await fn();
      notify(successMessage);
      setAction(null);
      setReason('');
      await load();
    } catch (e: any) {
      notify(`${t('Backoffice.Error')}: ${e?.response?.data?.message || e?.message || ''}`, true);
    } finally {
      setBusy(false);
    }
  };

  const approve = () =>
    run(async () => {
      if (!numericId) return;
      await bookingService.approve(numericId, {
        meetingLink: meetingLink.trim() || undefined,
        createMeetEvent,
        sendEmail,
        adminNotes: adminNotes.trim() || undefined,
      });
    }, t('Backoffice.BookingApproved'));

  const reject = () =>
    run(async () => {
      if (!numericId) return;
      if (!reason.trim()) throw new Error(t('Backoffice.RejectReasonRequired'));
      await bookingService.reject(numericId, { reason: reason.trim(), sendEmail });
    }, t('Backoffice.BookingRejected'));

  const cancel = () =>
    run(async () => {
      if (!numericId) return;
      await bookingService.cancel(numericId, { reason: reason.trim() || undefined, sendEmail });
    }, t('Backoffice.BookingCancelled'));

  const complete = () =>
    run(async () => {
      if (!numericId) return;
      await bookingService.complete(numericId);
    }, t('Backoffice.BookingCompleted'));

  const verifyPayment = () =>
    run(async () => {
      if (!numericId) return;
      await bookingService.verifyPayment(numericId);
    }, t('Backoffice.PaymentVerifiedNow'));

  const saveMeetingLink = () =>
    run(async () => {
      if (!numericId) return;
      await bookingService.update(numericId, { meetingLink: meetingLink.trim() });
    }, t('Backoffice.Updated'));

  const remove = async () => {
    if (!numericId) return;
    if (!confirm(t('Backoffice.ConfirmDelete'))) return;
    setBusy(true);
    try {
      await bookingService.remove(numericId);
      navigate('/bookings', { state: { message: t('Backoffice.Updated') } });
    } catch (e: any) {
      notify(`${t('Backoffice.Error')}: ${e?.response?.data?.message || e?.message || ''}`, true);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <i className="fas fa-spinner fa-spin fa-2x" style={{ color: '#7122d0' }} />
      </div>
    );
  }

  if (!booking) {
    return (
      <div>
        <div className={`alert ${isError ? 'alert-danger' : 'alert-success'}`}>{message || t('Backoffice.BookingNotFound')}</div>
        <button className="btn btn-secondary" onClick={() => navigate('/bookings')}>
          <i className="fas fa-arrow-left" /> {t('Backoffice.BackToList')}
        </button>
      </div>
    );
  }

  const isFinal = FINAL_STATUSES.includes(booking.status);
  const canReview = !isFinal;

  return (
    <div className="booking-detail">
      <div className="page-header">
        <div className="booking-detail-heading">
          <button type="button" className="back-link" onClick={() => navigate('/bookings')}>
            <i className="fas fa-arrow-left" /> {t('Backoffice.BackToList')}
          </button>
          <h4>{t('Backoffice.Booking')} #{booking.id}</h4>
        </div>
        <div className="content-header-actions">
          <span className={`badge ${statusBadgeClass(booking.status)}`}>{t(statusKey(booking.status))}</span>
          <span className={`badge ${paymentBadgeClass(booking.paymentStatus)}`}>
            {t(`Backoffice.Payment${booking.paymentStatus.charAt(0).toUpperCase() + booking.paymentStatus.slice(1)}`)}
          </span>
        </div>
      </div>

      {message && <div className={`alert ${isError ? 'alert-danger' : 'alert-success'}`}>{message}</div>}

      <div className="booking-summary-grid">
        <div className="booking-summary-card">
          <i className="fas fa-concierge-bell" />
          <div>
            <small>{t('Backoffice.Service')}</small>
            <strong>{booking.serviceTitle}</strong>
            {booking.servicePrice && <span>{booking.servicePrice}</span>}
          </div>
        </div>
        <div className="booking-summary-card">
          <i className="fas fa-calendar-day" />
          <div>
            <small>{t('Backoffice.Date')}</small>
            <strong>{booking.appointmentDate}</strong>
            <span>
              {booking.startTime}
              {booking.endTime ? ` - ${booking.endTime}` : ''}
            </span>
          </div>
        </div>
        <div className="booking-summary-card">
          <i className="fas fa-user" />
          <div>
            <small>{t('Backoffice.Client')}</small>
            <strong>{booking.clientName}</strong>
            <span>{booking.clientEmail}</span>
          </div>
        </div>
        <div className="booking-summary-card">
          <i className="fas fa-money-check-alt" />
          <div>
            <small>{t('Backoffice.Payment')}</small>
            <strong>{booking.paymentAmount || booking.servicePrice || '-'}</strong>
            <span>{booking.paymentReference || t('Backoffice.NoReference')}</span>
          </div>
        </div>
      </div>

      <div className="booking-detail-grid">
        <section className="edit-card booking-panel">
          <div className="card-header-custom">
            <i className="fas fa-info-circle" /> {t('Backoffice.BookingDetails')}
          </div>
          <div className="card-body-custom detail-rows">
            <div className="detail-row"><span>{t('Backoffice.Phone')}</span><strong>{booking.clientPhone || '-'}</strong></div>
            <div className="detail-row"><span>{t('Backoffice.Timezone')}</span><strong>{booking.timezone || '-'}</strong></div>
            <div className="detail-row"><span>{t('Backoffice.Duration')}</span><strong>{booking.durationMinutes ? `${booking.durationMinutes} min` : '-'}</strong></div>
            <div className="detail-row"><span>{t('Backoffice.Created')}</span><strong>{new Date(booking.createdAt).toLocaleString()}</strong></div>
            <div className="detail-row"><span>{t('Backoffice.ConfirmationToken')}</span><code className="detail-code">{booking.confirmationToken || '-'}</code></div>
            <div className="detail-row"><span>{t('Backoffice.PromotionCode')}</span><code className="detail-code">{booking.promotionCode || '-'}</code></div>
            <div className="detail-row"><span>{t('Backoffice.Notes')}</span><strong>{booking.notes || '-'}</strong></div>
            <div className="detail-row"><span>{t('Backoffice.AdminNotes')}</span><strong>{booking.adminNotes || '-'}</strong></div>
            {booking.rejectionReason && (
              <div className="detail-row"><span>{t('Backoffice.RejectionReason')}</span><strong className="text-danger">{booking.rejectionReason}</strong></div>
            )}
          </div>
        </section>

        <section className="edit-card booking-panel">
          <div className="card-header-custom">
            <i className="fas fa-money-bill-wave" /> {t('Backoffice.Payment')}
          </div>
          <div className="card-body-custom detail-rows">
            <div className="detail-row">
              <span>{t('Backoffice.PaymentStatus')}</span>
              <strong>{t(`Backoffice.Payment${booking.paymentStatus.charAt(0).toUpperCase() + booking.paymentStatus.slice(1)}`)}</strong>
            </div>
            <div className="detail-row"><span>{t('Backoffice.PaymentReference')}</span><strong>{booking.paymentReference || '-'}</strong></div>
            <div className="detail-row">
              <span>{t('Backoffice.PaymentProof')}</span>
              <strong>
                {booking.paymentProofUrl ? (
                  <a href={booking.paymentProofUrl} target="_blank" rel="noreferrer">
                    {t('Backoffice.OpenProof')}
                  </a>
                ) : '-'}
              </strong>
            </div>
            {booking.paymentStatus === 'submitted' && canReview && (
              <button className="btn btn-outline-success btn-block mt-1" disabled={busy} onClick={verifyPayment}>
                <i className="fas fa-check-double" /> {t('Backoffice.MarkPaymentVerified')}
              </button>
            )}
          </div>
        </section>

        <section className="edit-card booking-panel booking-panel-full">
          <div className="card-header-custom">
            <i className="fas fa-video" /> {t('Backoffice.Meeting')}
          </div>
          <div className="card-body-custom">
            <div className="detail-row">
              <span>{t('Backoffice.MeetingLink')}</span>
              <strong>
                {booking.meetingLink ? (
                  <a href={booking.meetingLink} target="_blank" rel="noreferrer">{booking.meetingLink}</a>
                ) : (
                  t('Backoffice.NoMeetingLink')
                )}
              </strong>
            </div>
            {booking.meetingProvider && (
              <div className="detail-row"><span>{t('Backoffice.MeetingProvider')}</span><strong>{booking.meetingProvider}</strong></div>
            )}
            <div className="meeting-editor">
              <input
                className="form-control"
                placeholder="https://meet.google.com/..."
                value={meetingLink}
                onChange={e => setMeetingLink(e.target.value)}
              />
              <button className="btn btn-outline-primary" disabled={busy} onClick={saveMeetingLink}>
                <i className="fas fa-save" /> {t('Backoffice.SaveMeetingLink')}
              </button>
            </div>
          </div>
        </section>
      </div>

      {canReview && (
        <section className="edit-card booking-actions-panel">
          <div className="card-header-custom">
            <i className="fas fa-tasks" /> {t('Backoffice.Actions')}
          </div>
          <div className="card-body-custom">
            {action === null && (
              <div className="booking-action-buttons">
                <button className="btn btn-success" onClick={() => setAction('approve')}>
                  <i className="fas fa-check" /> {t('Backoffice.ApproveBooking')}
                </button>
                <button className="btn btn-outline-success" onClick={() => setAction('reject')}>
                  <i className="fas fa-times" /> {t('Backoffice.RejectBooking')}
                </button>
                {booking.status === 'confirmed' && (
                  <button className="btn btn-outline-info" disabled={busy} onClick={complete}>
                    <i className="fas fa-check-double" /> {t('Backoffice.Complete')}
                  </button>
                )}
                <button className="btn btn-outline-danger" onClick={() => setAction('cancel')}>
                  <i className="fas fa-ban" /> {t('Backoffice.CancelBooking')}
                </button>
              </div>
            )}

            {action === 'approve' && (
              <div className="action-form">
                <h6>{t('Backoffice.ApproveBooking')}</h6>
                <label>{t('Backoffice.MeetingLinkOptional')}</label>
                <input
                  className="form-control"
                  placeholder="https://meet.google.com/..."
                  value={meetingLink}
                  onChange={e => setMeetingLink(e.target.value)}
                />
                <label className="checkbox-field mt-1">
                  <input type="checkbox" checked={createMeetEvent} onChange={e => setCreateMeetEvent(e.target.checked)} />
                  {t('Backoffice.CreateMeetEvent')}
                </label>
                <label className="checkbox-field">
                  <input type="checkbox" checked={sendEmail} onChange={e => setSendEmail(e.target.checked)} />
                  {t('Backoffice.SendEmailToClient')}
                </label>
                <label className="mt-1">{t('Backoffice.AdminNotes')}</label>
                <textarea className="form-control" rows={3} value={adminNotes} onChange={e => setAdminNotes(e.target.value)} />
                <div className="form-actions">
                  <button className="btn btn-success" disabled={busy} onClick={approve}>
                    {busy ? t('Backoffice.Saving') : t('Backoffice.ConfirmApprove')}
                  </button>
                  <button className="btn btn-secondary" disabled={busy} onClick={() => setAction(null)}>
                    {t('Backoffice.Cancel')}
                  </button>
                </div>
              </div>
            )}

            {action === 'reject' && (
              <div className="action-form">
                <h6>{t('Backoffice.RejectBooking')}</h6>
                <label>{t('Backoffice.RejectionReason')}</label>
                <textarea className="form-control" rows={3} value={reason} onChange={e => setReason(e.target.value)} />
                <label className="checkbox-field mt-1">
                  <input type="checkbox" checked={sendEmail} onChange={e => setSendEmail(e.target.checked)} />
                  {t('Backoffice.SendEmailToClient')}
                </label>
                <div className="form-actions">
                  <button className="btn btn-danger" disabled={busy} onClick={reject}>
                    {busy ? t('Backoffice.Saving') : t('Backoffice.ConfirmReject')}
                  </button>
                  <button className="btn btn-secondary" disabled={busy} onClick={() => setAction(null)}>
                    {t('Backoffice.Cancel')}
                  </button>
                </div>
              </div>
            )}

            {action === 'cancel' && (
              <div className="action-form">
                <h6>{t('Backoffice.CancelBooking')}</h6>
                <label>{t('Backoffice.CancelReason')}</label>
                <textarea className="form-control" rows={3} value={reason} onChange={e => setReason(e.target.value)} />
                <label className="checkbox-field mt-1">
                  <input type="checkbox" checked={sendEmail} onChange={e => setSendEmail(e.target.checked)} />
                  {t('Backoffice.SendEmailToClient')}
                </label>
                <div className="form-actions">
                  <button className="btn btn-danger" disabled={busy} onClick={cancel}>
                    {busy ? t('Backoffice.Saving') : t('Backoffice.ConfirmCancel')}
                  </button>
                  <button className="btn btn-secondary" disabled={busy} onClick={() => setAction(null)}>
                    {t('Backoffice.Cancel')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <div className="booking-danger-zone">
        <button className="btn btn-outline-danger" disabled={busy} onClick={remove}>
          <i className="fas fa-trash" /> {t('Backoffice.DeleteBooking')}
        </button>
      </div>
    </div>
  );
}
