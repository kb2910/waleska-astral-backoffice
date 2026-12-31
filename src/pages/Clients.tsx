import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import userService, { type AdminUser } from '../services/user.service';
import { getRouteMessage } from '../hooks/useEntityForm';
import './CrudPages.css';
import './Clients.css';

export default function Clients() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [items, setItems] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const message = getRouteMessage(location);

  const load = async () => {
    setLoading(true);
    try {
      const res = await userService.getAll();
      const all = Array.isArray(res?.data) ? res.data : [];
      setItems(all.filter(user => (user.role || 'user') === 'user'));
    } catch {
      setItems([]);
    }
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const remove = async (id: number) => {
    if (!confirm(t('Backoffice.ConfirmDelete'))) return;
    try {
      await userService.remove(id);
      await load();
    } catch (e: any) {
      alert(`${t('Backoffice.Error')}: ${e?.response?.data?.message || e?.message || ''}`);
    }
  };

  const query = search.trim().toLowerCase();
  const filtered = items.filter(item => {
    if (!query) return true;
    const text = [
      item.id,
      item.name,
      item.lastName,
      item.email,
      item.phone,
      item.birthDate,
      item.birthTime,
      item.birthCountry,
      item.birthCity,
      item.address,
    ].filter(Boolean).join(' ').toLowerCase();
    return text.includes(query);
  });

  const fullName = (item: AdminUser) =>
    [item.name, item.lastName].filter(Boolean).join(' ') || item.email;

  const initial = (item: AdminUser) =>
    (item.name || item.email || '?').trim().charAt(0).toUpperCase();

  return (
    <div>
      <div className="page-header">
        <div>
          <h4>{t('Backoffice.Clients')}</h4>
          <p className="page-subtitle">{t('Backoffice.ClientsSubtitle')}</p>
        </div>
        <div className="content-header-actions">
          <span className="media-count">{filtered.length} {t('Backoffice.ClientsCount')}</span>
        </div>
      </div>

      {message && <div className={`alert ${message.startsWith(t('Backoffice.Error')) ? 'alert-danger' : 'alert-success'}`}>{message}</div>}

      <div className="filter-bar clients-toolbar">
        <div className="search-wrapper clients-search">
          <i className="fas fa-search search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder={t('Backoffice.SearchClients')}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && <i className="fas fa-times search-clear" onClick={() => setSearch('')} />}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-4"><i className="fas fa-spinner fa-spin fa-2x" style={{ color: '#7122d0' }} /></div>
      ) : filtered.length === 0 ? (
        <div className="clients-empty">
          <i className="fas fa-user-friends" />
          <p>{t('Backoffice.NoClients')}</p>
        </div>
      ) : (
        <div className="clients-grid">
          {filtered.map(item => (
            <article key={item.id} className="client-card">
              <div className="client-card-head">
                <div className="client-avatar">{initial(item)}</div>
                <div className="client-title">
                  <h5>{fullName(item)}</h5>
                  <small>#{item.id} · {item.email}</small>
                </div>
                <span className={`badge ${item.is_active ? 'badge-active' : 'badge-inactive'}`}>
                  {item.is_active ? t('Backoffice.Active') : t('Backoffice.Inactive')}
                </span>
              </div>

              <div className="client-info-grid">
                <div className="client-info-item">
                  <span><i className="fas fa-envelope" /> {t('Backoffice.Email')}</span>
                  <strong>{item.email || '-'}</strong>
                </div>
                <div className="client-info-item">
                  <span><i className="fas fa-phone" /> {t('Backoffice.Phone')}</span>
                  <strong>{item.phone || '-'}</strong>
                </div>
                <div className="client-info-item">
                  <span><i className="fas fa-birthday-cake" /> {t('Backoffice.BirthDate')}</span>
                  <strong>{item.birthDate || '-'}</strong>
                </div>
                <div className="client-info-item">
                  <span><i className="fas fa-clock" /> {t('Backoffice.BirthTime')}</span>
                  <strong>{item.birthTime || '-'}</strong>
                </div>
                <div className="client-info-item">
                  <span><i className="fas fa-globe" /> {t('Backoffice.BirthCountry')}</span>
                  <strong>{item.birthCountry || '-'}</strong>
                </div>
                <div className="client-info-item">
                  <span><i className="fas fa-city" /> {t('Backoffice.BirthCity')}</span>
                  <strong>{item.birthCity || '-'}</strong>
                </div>
                <div className="client-info-item full">
                  <span><i className="fas fa-map-marker-alt" /> {t('Backoffice.Address')}</span>
                  <strong>{item.address || '-'}</strong>
                </div>
                <div className="client-info-item full">
                  <span><i className="fas fa-calendar-plus" /> {t('Backoffice.RegisteredAt')}</span>
                  <strong>{item.created_at ? new Date(item.created_at).toLocaleString() : '-'}</strong>
                </div>
                <div className="client-info-item full">
                  <span><i className="fas fa-history" /> {t('Backoffice.UpdatedAt')}</span>
                  <strong>{item.updated_at ? new Date(item.updated_at).toLocaleString() : '-'}</strong>
                </div>
              </div>

              <div className="client-card-actions">
                <button
                  className="btn btn-sm btn-outline-primary"
                  title={t('Backoffice.Edit')}
                  onClick={() => navigate(`/clients/${item.id}/edit`)}
                >
                  <i className="fas fa-edit" /> {t('Backoffice.Edit')}
                </button>
                <button
                  className="btn btn-sm btn-outline-danger"
                  title={t('Backoffice.Delete')}
                  onClick={() => remove(item.id)}
                >
                  <i className="fas fa-trash" /> {t('Backoffice.Delete')}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
