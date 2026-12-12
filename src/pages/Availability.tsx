import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import availabilityService, { type AvailabilityRule } from '../services/availability.service';
import serviceService, { type ServiceEntity } from '../services/service.service';
import './CrudPages.css';

const emptyRule = (): Partial<AvailabilityRule> => ({
  dayOfWeek: 1,
  startTime: '09:00',
  endTime: '18:00',
  isActive: true,
  serviceId: null,
  slotDurationMinutes: 60,
  bufferMinutes: 0,
  capacity: 1,
  timezone: 'America/Caracas',
});

const DAY_KEYS = [
  'Backoffice.Day0',
  'Backoffice.Day1',
  'Backoffice.Day2',
  'Backoffice.Day3',
  'Backoffice.Day4',
  'Backoffice.Day5',
  'Backoffice.Day6',
];

export default function Availability() {
  const { t } = useTranslation();
  const [rules, setRules] = useState<AvailabilityRule[]>([]);
  const [services, setServices] = useState<ServiceEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Partial<AvailabilityRule>>(emptyRule());
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rulesRes, servicesRes] = await Promise.all([
        availabilityService.getRules(),
        serviceService.getAll({ limit: 500 }).catch(() => ({ data: [] as ServiceEntity[] })),
      ]);
      setRules(Array.isArray(rulesRes?.data) ? rulesRes.data : []);
      setServices(Array.isArray(servicesRes?.data) ? servicesRes.data : []);
    } catch (e: any) {
      setRules([]);
      setMessage(`${t('Backoffice.Error')}: ${e?.response?.data?.message || e?.message || ''}`);
      setIsError(true);
    }
    setLoading(false);
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const setField = (key: keyof AvailabilityRule, value: unknown) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const startCreate = () => {
    setEditingId(null);
    setForm(emptyRule());
    setShowForm(true);
    setMessage('');
  };

  const startEdit = (rule: AvailabilityRule) => {
    setEditingId(rule.id ?? null);
    setForm({ ...rule });
    setShowForm(true);
    setMessage('');
  };

  const submit = async () => {
    if (!form.startTime || !form.endTime) {
      setMessage(t('Backoffice.TimeRangeRequired'));
      setIsError(true);
      return;
    }
    if (form.startTime >= form.endTime) {
      setMessage(t('Backoffice.InvalidTimeRange'));
      setIsError(true);
      return;
    }
    setSaving(true);
    try {
      const payload: Partial<AvailabilityRule> = {
        dayOfWeek: Number(form.dayOfWeek),
        startTime: form.startTime,
        endTime: form.endTime,
        isActive: form.isActive ?? true,
        serviceId: form.serviceId ? Number(form.serviceId) : undefined,
        slotDurationMinutes: Number(form.slotDurationMinutes) || 60,
        bufferMinutes: Number(form.bufferMinutes) || 0,
        capacity: Number(form.capacity) || 1,
        timezone: form.timezone || 'America/Caracas',
      };
      if (editingId) {
        await availabilityService.updateRule(editingId, payload);
      } else {
        await availabilityService.createRule(payload);
      }
      setMessage(t('Backoffice.Updated'));
      setIsError(false);
      setShowForm(false);
      await load();
    } catch (e: any) {
      setMessage(`${t('Backoffice.Error')}: ${e?.response?.data?.message || e?.message || ''}`);
      setIsError(true);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (rule: AvailabilityRule) => {
    if (!rule.id || !confirm(t('Backoffice.ConfirmDelete'))) return;
    try {
      await availabilityService.removeRule(rule.id);
      setMessage(t('Backoffice.Updated'));
      setIsError(false);
      await load();
    } catch (e: any) {
      setMessage(`${t('Backoffice.Error')}: ${e?.response?.data?.message || e?.message || ''}`);
      setIsError(true);
    }
  };

  const serviceName = (rule: AvailabilityRule) =>
    rule.serviceId ? services.find(s => s.id === rule.serviceId)?.title || `#${rule.serviceId}` : t('Backoffice.AllServices');

  return (
    <div>
      <div className="page-header">
        <h4>{t('Backoffice.Availability')}</h4>
        <button className="btn btn-primary" onClick={startCreate}>
          <i className="fas fa-plus" /> {t('Backoffice.AddAvailability')}
        </button>
      </div>

      {message && <div className={`alert ${isError ? 'alert-danger' : 'alert-success'}`}>{message}</div>}

      {showForm && (
        <div className="edit-card" style={{ marginBottom: 20 }}>
          <div className="card-header-custom">
            <i className="fas fa-clock" /> {editingId ? t('Backoffice.EditAvailability') : t('Backoffice.AddAvailability')}
          </div>
          <div className="card-body-custom">
            <div className="form-grid cols-3">
              <div className="form-field">
                <label>{t('Backoffice.DayOfWeek')}</label>
                <select className="form-control" value={form.dayOfWeek ?? 1} onChange={e => setField('dayOfWeek', Number(e.target.value))}>
                  {DAY_KEYS.map((key, index) => (
                    <option key={key} value={index}>{t(key)}</option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>{t('Backoffice.StartTime')}</label>
                <input type="time" className="form-control" value={form.startTime || '09:00'} onChange={e => setField('startTime', e.target.value)} />
              </div>
              <div className="form-field">
                <label>{t('Backoffice.EndTime')}</label>
                <input type="time" className="form-control" value={form.endTime || '18:00'} onChange={e => setField('endTime', e.target.value)} />
              </div>
              <div className="form-field">
                <label>{t('Backoffice.Service')}</label>
                <select
                  className="form-control"
                  value={form.serviceId ?? ''}
                  onChange={e => setField('serviceId', e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">{t('Backoffice.AllServices')}</option>
                  {services.map(s => (
                    <option key={s.id} value={s.id}>{s.title}</option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>{t('Backoffice.SlotDuration')}</label>
                <input type="number" min={15} max={480} className="form-control" value={form.slotDurationMinutes ?? 60} onChange={e => setField('slotDurationMinutes', Number(e.target.value))} />
              </div>
              <div className="form-field">
                <label>{t('Backoffice.BufferMinutes')}</label>
                <input type="number" min={0} max={120} className="form-control" value={form.bufferMinutes ?? 0} onChange={e => setField('bufferMinutes', Number(e.target.value))} />
              </div>
              <div className="form-field">
                <label>{t('Backoffice.Capacity')}</label>
                <input type="number" min={1} max={50} className="form-control" value={form.capacity ?? 1} onChange={e => setField('capacity', Number(e.target.value))} />
              </div>
              <div className="form-field">
                <label>{t('Backoffice.Timezone')}</label>
                <input className="form-control" value={form.timezone || ''} onChange={e => setField('timezone', e.target.value)} />
              </div>
              <div className="form-field">
                <label>{t('Backoffice.Active')}</label>
                <label className="checkbox-field">
                  <input type="checkbox" checked={form.isActive ?? true} onChange={e => setField('isActive', e.target.checked)} />
                  {t('Backoffice.Active')}
                </label>
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-success" disabled={saving} onClick={submit}>
                <i className="fas fa-save" /> {saving ? t('Backoffice.Saving') : t('Backoffice.Save')}
              </button>
              <button className="btn btn-secondary" onClick={() => setShowForm(false)}>{t('Backoffice.Cancel')}</button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-4"><i className="fas fa-spinner fa-spin fa-2x" style={{ color: '#7122d0' }} /></div>
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('Backoffice.DayOfWeek')}</th>
                <th>{t('Backoffice.Time')}</th>
                <th>{t('Backoffice.Service')}</th>
                <th>{t('Backoffice.SlotDuration')}</th>
                <th>{t('Backoffice.BufferMinutes')}</th>
                <th>{t('Backoffice.Capacity')}</th>
                <th>{t('Backoffice.Active')}</th>
                <th>{t('Backoffice.Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {rules.map(rule => (
                <tr key={rule.id}>
                  <td>{t(DAY_KEYS[rule.dayOfWeek] || DAY_KEYS[0])}</td>
                  <td>{rule.startTime} - {rule.endTime}</td>
                  <td>{serviceName(rule)}</td>
                  <td>{rule.slotDurationMinutes} min</td>
                  <td>{rule.bufferMinutes} min</td>
                  <td>{rule.capacity}</td>
                  <td>
                    <span className={`badge ${rule.isActive ? 'badge-active' : 'badge-inactive'}`}>
                      {rule.isActive ? t('Backoffice.Active') : t('Backoffice.Inactive')}
                    </span>
                  </td>
                  <td className="actions-cell">
                    <button className="btn btn-sm btn-outline-primary" onClick={() => startEdit(rule)} title={t('Backoffice.Edit')}>
                      <i className="fas fa-edit" />
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => remove(rule)} title={t('Backoffice.Delete')}>
                      <i className="fas fa-trash" />
                    </button>
                  </td>
                </tr>
              ))}
              {rules.length === 0 && (
                <tr><td colSpan={8} className="text-center text-muted">{t('Backoffice.NoAvailability')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
