import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import reminderService, {
  type AstrologyReminderEvent,
  type AstrologyRemindersResponse,
  type AstrologyEventType,
} from '../services/reminder.service';
import './CrudPages.css';
import './Reminders.css';

const WINDOWS = [7, 30, 90, 365];

const EVENT_ICONS: Record<AstrologyEventType, string> = {
  'solar-return': 'fas fa-sun',
  'lunar-return': 'fas fa-moon',
  'natal-hour': 'fas fa-clock',
};

export default function Reminders() {
  const { t } = useTranslation();
  const [days, setDays] = useState(30);
  const [data, setData] = useState<AstrologyRemindersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await reminderService.getAstrological(days));
    } catch (e: any) {
      setData(null);
      setError(`${t('Backoffice.Error')}: ${e?.response?.data?.message || e?.message || ''}`);
    }
    setLoading(false);
  }, [days, t]);

  useEffect(() => { void load(); }, [load]);

  const eventLabel = (type: AstrologyEventType) => {
    if (type === 'solar-return') return t('Backoffice.EventSolarReturn');
    if (type === 'lunar-return') return t('Backoffice.EventLunarReturn');
    return t('Backoffice.EventNatalHour');
  };

  const signLabel = (sign: string) => {
    const key = `Backoffice.Zodiac${sign.charAt(0).toUpperCase()}${sign.slice(1)}`;
    return t(key);
  };

  const formatDateTime = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString(undefined, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const countdown = (event: AstrologyReminderEvent) => {
    if (event.isToday) return t('Backoffice.Today');
    if (event.daysUntil < 1) {
      return `${Math.max(1, Math.round(event.hoursUntil))} h`;
    }
    return `${Math.ceil(event.daysUntil)} ${t('Backoffice.DaysShort')}`;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h4>{t('Backoffice.Reminders')}</h4>
          <p className="page-subtitle">{t('Backoffice.RemindersSubtitle')}</p>
        </div>
        {data && (
          <span className="media-count">
            {data.totalClients} {t('Backoffice.RemindersClients')} · {data.events.length} {t('Backoffice.RemindersEvents')}
          </span>
        )}
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="filter-bar">
        {WINDOWS.map(windowDays => (
          <button
            key={windowDays}
            type="button"
            className={`filter-btn ${days === windowDays ? 'active' : ''}`}
            onClick={() => setDays(windowDays)}
          >
            {t('Backoffice.RemindersDays', { count: windowDays })}
          </button>
        ))}
      </div>

      {data && (
        <p className="reminders-generated">
          <i className="fas fa-clock" /> {t('Backoffice.RemindersGeneratedAt')}: {formatDateTime(data.now)}
        </p>
      )}

      {loading ? (
        <div className="text-center py-4">
          <i className="fas fa-spinner fa-spin fa-2x" style={{ color: '#7122d0' }} />
        </div>
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('Backoffice.Client')}</th>
                <th>{t('Backoffice.BirthData')}</th>
                <th>{t('Backoffice.BirthPlace')}</th>
                <th>{t('Backoffice.AstrologicalEvent')}</th>
                <th>{t('Backoffice.EventAt')}</th>
                <th>{t('Backoffice.Countdown')}</th>
              </tr>
            </thead>
            <tbody>
              {(data?.events || []).map((event, index) => (
                <tr
                  key={`${event.userId}-${event.type}-${event.eventAt}-${index}`}
                  className={event.isToday ? 'reminder-today' : ''}
                >
                  <td>
                    <div className="comment-client">
                      <strong>{event.clientName}</strong>
                      <small>{event.email}</small>
                      {event.phone && <small>{event.phone}</small>}
                    </div>
                  </td>
                  <td>
                    <div className="comment-client">
                      <strong>{event.birthDate} · {event.birthTime}</strong>
                      <small>
                        {signLabel(event.sunSign)}
                        {event.age !== null ? ` · ${event.age} ${t('Backoffice.YearsOld')}` : ''}
                      </small>
                    </div>
                  </td>
                  <td>
                    {[event.birthCity, event.birthCountry].filter(Boolean).join(', ') || '-'}
                  </td>
                  <td>
                    <span className={`reminder-event-badge reminder-event-${event.type}`}>
                      <i className={EVENT_ICONS[event.type]} /> {eventLabel(event.type)}
                    </span>
                  </td>
                  <td>{formatDateTime(event.eventAt)}</td>
                  <td>
                    <span className={`badge ${event.isToday ? 'badge-pending' : 'badge-secondary'}`}>
                      {countdown(event)}
                    </span>
                  </td>
                </tr>
              ))}
              {(!data || data.events.length === 0) && (
                <tr>
                  <td colSpan={6} className="text-center text-muted">
                    {t('Backoffice.NoReminders')}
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
