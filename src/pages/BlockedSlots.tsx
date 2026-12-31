import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import availabilityService, { type BlockedSlot } from '../services/availability.service';
import serviceService, { type ServiceEntity } from '../services/service.service';
import './CrudPages.css';

const today = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};

const emptyBlock = (): Partial<BlockedSlot> => ({
  date: today(),
  allDay: true,
  startTime: '09:00',
  endTime: '18:00',
  serviceId: null,
  reason: '',
});

export default function BlockedSlots() {
  const { t } = useTranslation();
  const [items, setItems] = useState<BlockedSlot[]>([]);
  const [services, setServices] = useState<ServiceEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Partial<BlockedSlot>>(emptyBlock());
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [blocks, servicesRes] = await Promise.all([
        availabilityService.getBlockedSlots(),
        serviceService.getAll({ limit: 500 }).catch(() => ({ data: [] as ServiceEntity[] })),
      ]);
      setItems(Array.isArray(blocks?.data) ? blocks.data : []);
      setServices(Array.isArray(servicesRes?.data) ? servicesRes.data : []);
    } catch (e: any) {
      setItems([]);
      setMessage(`${t('Backoffice.Error')}: ${e?.response?.data?.message || e?.message || ''}`);
      setIsError(true);
    }
    setLoading(false);
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const setField = (key: keyof BlockedSlot, value: unknown) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const startCreate = () => {
    setForm(emptyBlock());
    setShowForm(true);
    setMessage('');
  };

  const submit = async () => {
    if (!form.date) {
      setMessage(t('Backoffice.DateRequired'));
      setIsError(true);
      return;
    }
    if (form.date < today()) {
      setMessage(t('Backoffice.BlockedSlotDatePast'));
      setIsError(true);
      return;
    }
    if (!form.allDay && (!form.startTime || !form.endTime)) {
      setMessage(t('Backoffice.TimeRangeRequired'));
      setIsError(true);
      return;
    }
    if (!form.allDay && form.startTime && form.endTime && form.startTime >= form.endTime) {
      setMessage(t('Backoffice.InvalidTimeRange'));
      setIsError(true);
      return;
    }
    setSaving(true);
    try {
      await availabilityService.createBlockedSlot({
        date: form.date,
        allDay: form.allDay ?? false,
        startTime: form.allDay ? undefined : form.startTime,
        endTime: form.allDay ? undefined : form.endTime,
        serviceId: form.serviceId ? Number(form.serviceId) : undefined,
        reason: form.reason || undefined,
      });
      setMessage(t('Backoffice.Created'));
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

  const remove = async (item: BlockedSlot) => {
    if (!item.id || !confirm(t('Backoffice.ConfirmDelete'))) return;
    try {
      await availabilityService.removeBlockedSlot(item.id);
      setMessage(t('Backoffice.Updated'));
      setIsError(false);
      await load();
    } catch (e: any) {
      setMessage(`${t('Backoffice.Error')}: ${e?.response?.data?.message || e?.message || ''}`);
      setIsError(true);
    }
  };

  const serviceName = (item: BlockedSlot) =>
    item.serviceId ? services.find(s => s.id === item.serviceId)?.title || `#${item.serviceId}` : t('Backoffice.AllServices');

  return (
    <div>
      <div className="page-header">
        <h4>{t('Backoffice.BlockedSlots')}</h4>
        <button className="btn btn-primary" onClick={startCreate}>
          <i className="fas fa-plus" /> {t('Backoffice.AddBlockedSlot')}
        </button>
      </div>

      {message && <div className={`alert ${isError ? 'alert-danger' : 'alert-success'}`}>{message}</div>}

      {showForm && (
        <div className="edit-card" style={{ marginBottom: 20 }}>
          <div className="card-header-custom">
            <i className="fas fa-ban" /> {t('Backoffice.AddBlockedSlot')}
          </div>
          <div className="card-body-custom">
            <div className="form-grid cols-3">
              <div className="form-field">
                <label>{t('Backoffice.Date')}</label>
                <input type="date" className="form-control" min={today()} value={form.date || ''} onChange={e => setField('date', e.target.value)} />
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
                <label>{t('Backoffice.Reason')}</label>
                <input className="form-control" value={form.reason || ''} onChange={e => setField('reason', e.target.value)} />
              </div>
              <div className="form-field">
                <label>{t('Backoffice.AllDay')}</label>
                <label className="checkbox-field">
                  <input type="checkbox" checked={form.allDay ?? false} onChange={e => setField('allDay', e.target.checked)} />
                  {t('Backoffice.AllDay')}
                </label>
              </div>
              {!form.allDay && (
                <>
                  <div className="form-field">
                    <label>{t('Backoffice.StartTime')}</label>
                    <input type="time" className="form-control" value={form.startTime || '09:00'} onChange={e => setField('startTime', e.target.value)} />
                  </div>
                  <div className="form-field">
                    <label>{t('Backoffice.EndTime')}</label>
                    <input type="time" className="form-control" value={form.endTime || '18:00'} onChange={e => setField('endTime', e.target.value)} />
                  </div>
                </>
              )}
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
                <th>{t('Backoffice.Date')}</th>
                <th>{t('Backoffice.Time')}</th>
                <th>{t('Backoffice.Service')}</th>
                <th>{t('Backoffice.Reason')}</th>
                <th>{t('Backoffice.Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id}>
                  <td>{item.date}</td>
                  <td>{item.allDay ? t('Backoffice.AllDay') : `${item.startTime} - ${item.endTime}`}</td>
                  <td>{serviceName(item)}</td>
                  <td>{item.reason || '-'}</td>
                  <td className="actions-cell">
                    <button className="btn btn-sm btn-outline-danger" onClick={() => remove(item)} title={t('Backoffice.Delete')}>
                      <i className="fas fa-trash" />
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan={5} className="text-center text-muted">{t('Backoffice.NoBlockedSlots')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
