import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import commentService, { type CommentItem, type CommentStatus } from '../services/comment.service';
import './CrudPages.css';

const STATUSES: Array<'all' | CommentStatus> = ['pending', 'approved', 'rejected', 'all'];

export default function Comments() {
  const { t } = useTranslation();
  const [items, setItems] = useState<CommentItem[]>([]);
  const [filter, setFilter] = useState<'all' | CommentStatus>('pending');
  const [lang, setLang] = useState('es');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await commentService.getAll({
        status: filter === 'all' ? undefined : filter,
      });
      setItems(Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []);
    } catch {
      setItems([]);
    }
    setLoading(false);
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const filteredItems = items.filter(item => (item.language || '').toLowerCase() === lang);

  const approve = async (item: CommentItem) => {
    setBusyId(item.id);
    setMessage('');
    try {
      await commentService.approve(item.id);
      setMessage(t('Backoffice.CommentApproved'));
      await load();
    } catch (error: any) {
      setMessage(`${t('Backoffice.Error')}: ${error?.response?.data?.message || error?.message || ''}`);
    }
    setBusyId(null);
  };

  const reject = async (item: CommentItem) => {
    if (!confirm(t('Backoffice.CommentRejectConfirm'))) return;
    setBusyId(item.id);
    setMessage('');
    try {
      await commentService.reject(item.id);
      setMessage(t('Backoffice.CommentRejected'));
      await load();
    } catch (error: any) {
      setMessage(`${t('Backoffice.Error')}: ${error?.response?.data?.message || error?.message || ''}`);
    }
    setBusyId(null);
  };

  const remove = async (item: CommentItem) => {
    if (!confirm(t('Backoffice.ConfirmDelete'))) return;
    setBusyId(item.id);
    setMessage('');
    try {
      await commentService.remove(item.id);
      await load();
    } catch (error: any) {
      setMessage(`${t('Backoffice.Error')}: ${error?.response?.data?.message || error?.message || ''}`);
    }
    setBusyId(null);
  };

  const statusLabel = (status: CommentStatus) => {
    if (status === 'approved') return t('Backoffice.Approved');
    if (status === 'rejected') return t('Backoffice.Rejected');
    return t('Backoffice.Pending');
  };

  const statusClass = (status: CommentStatus) => {
    if (status === 'approved') return 'badge-active';
    if (status === 'rejected') return 'badge-cancelled';
    return 'badge-pending';
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h4>{t('Backoffice.Comments')}</h4>
          <p className="page-subtitle">{t('Backoffice.CommentsSubtitle')}</p>
        </div>
        <span className="media-count">{filteredItems.length} {t('Backoffice.CommentsCount')}</span>
      </div>

      <div className="lang-tabs">
        <button className={`lang-tab ${lang === 'es' ? 'active' : ''}`} onClick={() => setLang('es')}>Español</button>
        <button className={`lang-tab ${lang === 'en' ? 'active' : ''}`} onClick={() => setLang('en')}>English</button>
      </div>

      {message && (
        <div className={`alert ${message.startsWith(t('Backoffice.Error')) ? 'alert-danger' : 'alert-success'}`}>
          {message}
        </div>
      )}

      <div className="filter-bar">
        {STATUSES.map(status => (
          <button
            key={status}
            className={`filter-btn ${filter === status ? 'active' : ''}`}
            onClick={() => setFilter(status)}
          >
            {status === 'all' ? t('Backoffice.All') : statusLabel(status)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-4"><i className="fas fa-spinner fa-spin fa-2x" style={{ color: '#7122d0' }} /></div>
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('Backoffice.ID')}</th>
                <th>{t('Backoffice.Client')}</th>
                <th>{t('Backoffice.Content')}</th>
                <th>{t('Backoffice.Rating')}</th>
                <th>{t('Backoffice.Language')}</th>
                <th>{t('Backoffice.Date')}</th>
                <th>{t('Backoffice.Status')}</th>
                <th>{t('Backoffice.Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map(item => (
                <tr key={item.id}>
                  <td>{item.id}</td>
                  <td>
                    <div className="comment-client">
                      <strong>{item.name}</strong>
                      {item.email && <small>{item.email}</small>}
                    </div>
                  </td>
                  <td className="content-preview">{item.content}</td>
                  <td>
                    {Array.from({ length: 5 }, (_, i) => (
                      <i
                        key={i}
                        className="fas fa-star"
                        style={{ color: i < (item.rating || 0) ? '#ffc107' : '#333', fontSize: '11px' }}
                      />
                    ))}
                  </td>
                  <td>{item.language?.toUpperCase()}</td>
                  <td>{new Date(item.createdAt).toLocaleDateString()}</td>
                  <td>
                    <span className={`badge ${statusClass(item.status)}`}>{statusLabel(item.status)}</span>
                  </td>
                  <td className="actions-cell">
                    {item.status !== 'approved' && (
                      <button
                        className="btn btn-sm btn-outline-success"
                        title={t('Backoffice.Approve')}
                        disabled={busyId === item.id}
                        onClick={() => approve(item)}
                      >
                        <i className="fas fa-check" />
                      </button>
                    )}
                    {item.status !== 'rejected' && (
                      <button
                        className="btn btn-sm btn-outline-warning"
                        title={t('Backoffice.Reject')}
                        disabled={busyId === item.id}
                        onClick={() => reject(item)}
                      >
                        <i className="fas fa-ban" />
                      </button>
                    )}
                    <button
                      className="btn btn-sm btn-outline-danger"
                      title={t('Backoffice.Delete')}
                      disabled={busyId === item.id}
                      onClick={() => remove(item)}
                    >
                      <i className="fas fa-trash" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center text-muted">{t('Backoffice.NoComments')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
