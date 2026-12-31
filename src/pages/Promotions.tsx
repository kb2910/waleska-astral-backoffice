import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import promotionService, { type Promotion } from '../services/promotion.service';
import { getRouteMessage } from '../hooks/useEntityForm';
import './CrudPages.css';

export default function Promotions() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [items, setItems] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState('es');
  const message = getRouteMessage(location);

  const load = async () => {
    setLoading(true);
    try {
      const res = await promotionService.getAll();
      setItems(Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []);
    } catch { setItems([]); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = items.filter(item => (item.language || '').toLowerCase() === lang);

  const remove = async (id: number) => {
    if (!confirm(t('Backoffice.ConfirmDelete'))) return;
    await promotionService.remove(id);
    load();
  };

  return (
    <div>
      <div className="page-header">
        <h4>{t('Backoffice.Promotions')}</h4>
        <button className="btn btn-primary" onClick={() => navigate('/promotions/new')}>
          <i className="fas fa-plus" /> {t('Backoffice.CreateNewPromotion')}
        </button>
      </div>

      <div className="lang-tabs">
        <button className={`lang-tab ${lang === 'es' ? 'active' : ''}`} onClick={() => setLang('es')}>Español</button>
        <button className={`lang-tab ${lang === 'en' ? 'active' : ''}`} onClick={() => setLang('en')}>English</button>
      </div>

      {message && <div className={`alert ${message.startsWith(t('Backoffice.Error')) ? 'alert-danger' : 'alert-success'}`}>{message}</div>}

      {loading ? (
        <div className="text-center py-4"><i className="fas fa-spinner fa-spin fa-2x" style={{ color: '#7122d0' }} /></div>
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('Backoffice.ID')}</th>
                <th>{t('Backoffice.Code')}</th>
                <th>{t('Backoffice.Title')}</th>
                <th>{t('Backoffice.AppliesTo')}</th>
                <th>{t('Backoffice.Type')}</th>
                <th>{t('Backoffice.Value')}</th>
                <th>{t('Backoffice.Uses')}</th>
                <th>{t('Backoffice.Active')}</th>
                <th>{t('Backoffice.Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => (
                <tr key={item.id}>
                  <td>{item.id}</td>
                  <td><code>{item.code}</code></td>
                  <td>{item.title}</td>
                  <td className="promotion-applies-cell">
                    <span className="promotion-applies-badge">
                      {(item.applicableProductIds || []).length} {t('Backoffice.TargetProductsShort')}
                    </span>
                    <span className="promotion-applies-badge">
                      {(item.applicableServiceIds || []).length} {t('Backoffice.TargetServicesShort')}
                    </span>
                  </td>
                  <td>{item.discountType}</td>
                  <td>{item.discountType === 'percentage' ? `${item.discountValue}%` : `$${item.discountValue}`}</td>
                  <td>{item.currentUses || 0}/{item.maxUses || '∞'}</td>
                  <td><span className={`badge ${item.isActive ? 'badge-active' : 'badge-inactive'}`}>{item.isActive ? t('Backoffice.Active') : t('Backoffice.Inactive')}</span></td>
                  <td className="actions-cell">
                    <button className="btn btn-sm btn-outline-primary" title={t('Backoffice.Edit')} onClick={() => navigate(`/promotions/${item.id}/edit`)}><i className="fas fa-edit" /></button>
                    <button className="btn btn-sm btn-outline-danger" title={t('Backoffice.Delete')} onClick={() => remove(item.id!)}><i className="fas fa-trash" /></button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={9} className="text-center text-muted">{t('Backoffice.NoPromotions')}</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
