import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import integrationService, {
  type IntegrationGroup,
  type IntegrationSetting,
  type IntegrationTestResult,
} from '../services/integration.service';
import './CrudPages.css';
import './Integrations.css';

interface FieldDefinition {
  key: string;
  labelKey: string;
  type?: 'text' | 'password' | 'textarea' | 'select';
  autoComplete?: string;
  options?: { value: string; labelKey: string }[];
}

interface GroupDefinition {
  key: IntegrationGroup;
  titleKey: string;
  hintKey: string;
  icon: string;
  fields: FieldDefinition[];
  test?: 'smtp' | 'google';
}

const GROUPS: GroupDefinition[] = [
  {
    key: 'smtp',
    titleKey: 'Backoffice.SmtpConfig',
    hintKey: 'Backoffice.SmtpHint',
    icon: 'fas fa-envelope-open-text',
    test: 'smtp',
    fields: [
      { key: 'EMAIL_HOST', labelKey: 'Backoffice.IntegrationField.EMAIL_HOST' },
      { key: 'EMAIL_PORT', labelKey: 'Backoffice.IntegrationField.EMAIL_PORT' },
      { key: 'EMAIL_USER', labelKey: 'Backoffice.IntegrationField.EMAIL_USER', autoComplete: 'username' },
      { key: 'EMAIL_PASSWORD', labelKey: 'Backoffice.IntegrationField.EMAIL_PASSWORD', type: 'password', autoComplete: 'new-password' },
      { key: 'MAIL_FROM', labelKey: 'Backoffice.IntegrationField.MAIL_FROM' },
      { key: 'BOOKING_ADMIN_EMAIL', labelKey: 'Backoffice.IntegrationField.BOOKING_ADMIN_EMAIL' },
    ],
  },
  {
    key: 'google',
    titleKey: 'Backoffice.GoogleConfig',
    hintKey: 'Backoffice.GoogleHint',
    icon: 'fas fa-video',
    test: 'google',
    fields: [
      {
        key: 'GOOGLE_AUTH_MODE',
        labelKey: 'Backoffice.IntegrationField.GOOGLE_AUTH_MODE',
        type: 'select',
        options: [
          { value: 'auto', labelKey: 'Backoffice.GoogleAuthModeAuto' },
          { value: 'oauth2', labelKey: 'Backoffice.GoogleAuthModeOAuth2' },
          { value: 'service_account', labelKey: 'Backoffice.GoogleAuthModeServiceAccount' },
        ],
      },
      { key: 'GOOGLE_CLIENT_ID', labelKey: 'Backoffice.IntegrationField.GOOGLE_CLIENT_ID' },
      { key: 'GOOGLE_CLIENT_SECRET', labelKey: 'Backoffice.IntegrationField.GOOGLE_CLIENT_SECRET', type: 'password', autoComplete: 'off' },
      { key: 'GOOGLE_REFRESH_TOKEN', labelKey: 'Backoffice.IntegrationField.GOOGLE_REFRESH_TOKEN', type: 'password', autoComplete: 'off' },
      { key: 'GOOGLE_CALENDAR_ID', labelKey: 'Backoffice.IntegrationField.GOOGLE_CALENDAR_ID' },
      { key: 'GOOGLE_SERVICE_ACCOUNT_EMAIL', labelKey: 'Backoffice.IntegrationField.GOOGLE_SERVICE_ACCOUNT_EMAIL' },
      { key: 'GOOGLE_PRIVATE_KEY', labelKey: 'Backoffice.IntegrationField.GOOGLE_PRIVATE_KEY', type: 'textarea' },
      { key: 'GOOGLE_IMPERSONATED_USER', labelKey: 'Backoffice.IntegrationField.GOOGLE_IMPERSONATED_USER' },
    ],
  },
  {
    key: 'app',
    titleKey: 'Backoffice.AppConfig',
    hintKey: 'Backoffice.AppConfigHint',
    icon: 'fas fa-link',
    fields: [
      { key: 'WEB_APP_URL', labelKey: 'Backoffice.IntegrationField.WEB_APP_URL' },
      { key: 'BACKOFFICE_APP_URL', labelKey: 'Backoffice.IntegrationField.BACKOFFICE_APP_URL' },
      { key: 'APP_TIMEZONE', labelKey: 'Backoffice.IntegrationField.APP_TIMEZONE' },
    ],
  },
];

function sourceBadgeClass(source: IntegrationSetting['source']): string {
  if (source === 'database') return 'integration-source database';
  if (source === 'env') return 'integration-source env';
  if (source === 'default') return 'integration-source default';
  return 'integration-source none';
}

export default function Integrations() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<IntegrationSetting[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'danger'; text: string } | null>(null);
  const [testing, setTesting] = useState<Record<string, boolean>>({});
  const [testResults, setTestResults] = useState<Record<string, IntegrationTestResult>>({});

  const settingsByKey = useMemo(() => {
    const map: Record<string, IntegrationSetting> = {};
    settings.forEach(setting => { map[setting.key] = setting; });
    return map;
  }, [settings]);

  const applySettings = (next: IntegrationSetting[]) => {
    setSettings(next);
    const nextValues: Record<string, string> = {};
    next.forEach(setting => {
      nextValues[setting.key] = setting.isSecret ? '' : setting.value || '';
    });
    setValues(nextValues);
    setDirty([]);
  };

  const load = async () => {
    setLoading(true);
    try {
      const data = await integrationService.getSettings();
      applySettings(data);
    } catch (error: any) {
      setMessage({
        type: 'danger',
        text: t('Backoffice.Error') + ': ' + (error.response?.data?.message || error.message),
      });
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const onChange = (key: string, value: string) => {
    setValues(prev => ({ ...prev, [key]: value }));
    setDirty(prev => (prev.includes(key) ? prev : [...prev, key]));
  };

  const save = async () => {
    if (dirty.length === 0) {
      setMessage({ type: 'success', text: t('Backoffice.IntegrationNoChanges') });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const payload: Record<string, string | null> = {};
      dirty.forEach(key => { payload[key] = values[key] ?? ''; });
      const next = await integrationService.saveSettings(payload);
      applySettings(next);
      setMessage({ type: 'success', text: t('Backoffice.IntegrationsSaved') });
    } catch (error: any) {
      setMessage({
        type: 'danger',
        text: t('Backoffice.Error') + ': ' + (error.response?.data?.message || error.message),
      });
    }
    setSaving(false);
  };

  const clearStoredValue = async (setting: IntegrationSetting) => {
    if (!confirm(t('Backoffice.IntegrationClearConfirm', { key: setting.key }))) return;
    setMessage(null);
    try {
      const next = await integrationService.resetSetting(setting.key);
      applySettings(next);
      setMessage({ type: 'success', text: t('Backoffice.IntegrationCleared', { key: setting.key }) });
    } catch (error: any) {
      setMessage({
        type: 'danger',
        text: t('Backoffice.Error') + ': ' + (error.response?.data?.message || error.message),
      });
    }
  };

  const testConnection = async (kind: 'smtp' | 'google') => {
    setTesting(prev => ({ ...prev, [kind]: true }));
    setTestResults(prev => {
      const next = { ...prev };
      delete next[kind];
      return next;
    });
    try {
      const result = kind === 'smtp'
        ? await integrationService.testSmtp()
        : await integrationService.testGoogle();
      setTestResults(prev => ({ ...prev, [kind]: result }));
    } catch (error: any) {
      setTestResults(prev => ({
        ...prev,
        [kind]: {
          ok: false,
          message: error.response?.data?.message || error.message,
        },
      }));
    }
    setTesting(prev => ({ ...prev, [kind]: false }));
  };

  const renderSource = (setting: IntegrationSetting) => {
    if (setting.source === 'database') return t('Backoffice.IntegrationSourceDatabase');
    if (setting.source === 'env') return t('Backoffice.IntegrationSourceEnv');
    if (setting.source === 'default') return t('Backoffice.IntegrationSourceDefault');
    return t('Backoffice.IntegrationSourceNone');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h4>{t('Backoffice.Integrations')}</h4>
          <p className="integration-subtitle">{t('Backoffice.IntegrationsSubtitle')}</p>
        </div>
        <button className="btn btn-success" onClick={save} disabled={saving || loading}>
          <i className="fas fa-save" /> {saving ? t('Backoffice.Saving') : t('Backoffice.SaveAll')}
        </button>
      </div>

      {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}

      {loading ? (
        <div className="text-center py-4"><i className="fas fa-spinner fa-spin fa-2x" style={{ color: '#7122d0' }} /></div>
      ) : (
        GROUPS.map(group => (
          <section key={group.key} className="integration-card">
            <div className="integration-card-header">
              <div className="integration-card-title">
                <i className={group.icon} />
                <div>
                  <h5>{t(group.titleKey)}</h5>
                  <p>{t(group.hintKey)}</p>
                </div>
              </div>
              {group.test && (
                <button
                  type="button"
                  className="btn btn-outline-primary"
                  onClick={() => testConnection(group.test!)}
                  disabled={testing[group.test]}
                >
                  <i className={`fas ${testing[group.test] ? 'fa-spinner fa-spin' : 'fa-plug'}`} />
                  {' '}
                  {testing[group.test] ? t('Backoffice.TestingConnection') : t('Backoffice.TestConnection')}
                </button>
              )}
            </div>

            {group.test && testResults[group.test] && (
              <div className={`alert ${testResults[group.test].ok ? 'alert-success' : 'alert-danger'} integration-test-result`}>
                {testResults[group.test].message}
              </div>
            )}

            <div className="integration-grid">
              {group.fields.map(field => {
                const setting = settingsByKey[field.key];
                const value = values[field.key] ?? '';
                const isSecret = setting?.isSecret ?? field.type === 'password';
                const placeholder = isSecret
                  ? (setting?.hasValue
                    ? t('Backoffice.IntegrationSecretPlaceholder')
                    : t('Backoffice.IntegrationEmptyPlaceholder'))
                  : t('Backoffice.IntegrationEmptyPlaceholder');
                const fieldId = `integration-${field.key}`;

                return (
                  <div
                    key={field.key}
                    className={`integration-field ${field.type === 'textarea' ? 'full' : ''}`}
                  >
                    <div className="integration-label-row">
                      <label htmlFor={fieldId}>{t(field.labelKey)}</label>
                      {setting && (
                        <span className="integration-meta">
                          <span className={sourceBadgeClass(setting.source)}>{renderSource(setting)}</span>
                          {setting.source === 'database' && (
                            <button
                              type="button"
                              className="integration-clear"
                              onClick={() => clearStoredValue(setting)}
                              title={t('Backoffice.IntegrationClear')}
                            >
                              <i className="fas fa-undo" />
                            </button>
                          )}
                        </span>
                      )}
                    </div>

                    {field.type === 'textarea' ? (
                      <textarea
                        id={fieldId}
                        className="form-control"
                        rows={5}
                        value={value}
                        placeholder={placeholder}
                        onChange={e => onChange(field.key, e.target.value)}
                      />
                    ) : field.type === 'select' ? (
                      <select
                        id={fieldId}
                        className="form-control"
                        value={value || 'auto'}
                        onChange={e => onChange(field.key, e.target.value)}
                      >
                        {(field.options || []).map(option => (
                          <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={fieldId}
                        type={isSecret ? 'password' : field.key === 'EMAIL_PORT' ? 'number' : 'text'}
                        className="form-control"
                        value={value}
                        placeholder={placeholder}
                        autoComplete={field.autoComplete || 'off'}
                        onChange={e => onChange(field.key, e.target.value)}
                      />
                    )}

                    {isSecret && setting?.hasValue && (
                      <small className="integration-secret-hint">
                        {t('Backoffice.IntegrationSecretHint')}
                      </small>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))
      )}

      <div className="integration-note">
        <i className="fas fa-shield-alt" />
        <span>{t('Backoffice.IntegrationSecurityNote')}</span>
      </div>
    </div>
  );
}
