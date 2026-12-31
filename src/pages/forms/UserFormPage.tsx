import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import EntityFormPage from '../../components/EntityFormPage';
import { useEntityForm } from '../../hooks/useEntityForm';
import userService, { type AdminUser } from '../../services/user.service';
import locationService, { type CountryOption } from '../../services/location.service';
import { isAtLeastAge, maxBirthDate } from '../../utils/date';

type UserFormMode = 'admin' | 'client';

export default function UserFormPage({ mode = 'admin' }: { mode?: UserFormMode }) {
  const { t } = useTranslation();
  const { id } = useParams();
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const isClient = mode === 'client';
  const backTo = isClient ? '/clients' : '/users';

  const emptyUser = (): Partial<AdminUser> => ({
    name: '',
    lastName: '',
    email: '',
    hash: '',
    phone: '',
    address: '',
    birthDate: '',
    birthTime: '',
    birthCountry: '',
    birthCity: '',
    role: isClient ? 'user' : 'admin',
    is_active: true,
  });

  const form = useEntityForm<AdminUser>({
    service: userService,
    id,
    empty: emptyUser,
    backTo,
    createdMessage: t('Backoffice.Created'),
    updatedMessage: t('Backoffice.Updated'),
    errorMessage: t('Backoffice.Error'),
    validate: current => {
      const errors: string[] = [];
      if (!current.name?.trim()) errors.push(t('Backoffice.NameRequired'));
      if (!current.email?.trim()) errors.push(t('Backoffice.EmailRequired'));
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(current.email)) errors.push(t('Backoffice.InvalidEmail'));
      if (!isClient) {
        if (!current.phone?.trim()) errors.push(t('Backoffice.PhoneRequired'));
        if (!current.address?.trim()) errors.push(t('Backoffice.AddressRequired'));
      }
      if (current.birthDate?.trim() && !isAtLeastAge(current.birthDate, 18)) {
        errors.push(t('Backoffice.BirthDateMinAge'));
      }
      if (!current.id) {
        if (!current.hash?.trim()) errors.push(t('Backoffice.PasswordRequired'));
        else if (current.hash.trim().length < 8) errors.push(t('Backoffice.PasswordMinLength'));
      } else if (current.hash?.trim() && current.hash.trim().length < 8) {
        errors.push(t('Backoffice.PasswordMinLength'));
      }
      return errors;
    },
    transform: current => {
      // La API usa whitelist estricta: no acepta id ni fechas en el body.
      const { id: _id, created_at, updated_at, ...rest } = current;
      void _id; void created_at; void updated_at;
      const payload: Partial<AdminUser> = { ...rest, role: isClient ? 'user' : 'admin' };
      // La API no devuelve el hash, así que el campo empieza vacío.
      // Solo se envía si el usuario escribió una contraseña nueva; vacío = no cambiar.
      if (!payload.hash?.trim()) delete payload.hash;
      for (const field of ['lastName', 'birthDate', 'birthTime', 'birthCountry', 'birthCity'] as const) {
        if (!payload[field]?.trim()) delete payload[field];
      }
      return payload;
    },
  });

  useEffect(() => {
    let active = true;
    locationService.getCountries()
      .then(list => { if (active) setCountries(Array.isArray(list) ? list : []); })
      .catch(() => { if (active) setCountries([]); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const countryName = form.form.birthCountry;
    if (!countryName) {
      setCities([]);
      setLoadingCities(false);
      return;
    }
    const country = countries.find(item => item.name === countryName);
    if (!country) {
      setCities([]);
      return;
    }

    let active = true;
    setLoadingCities(true);
    locationService.getCities(country.code)
      .then(list => { if (active) { setCities(Array.isArray(list) ? list : []); setLoadingCities(false); } })
      .catch(() => { if (active) { setCities([]); setLoadingCities(false); } });
    return () => { active = false; };
  }, [form.form.birthCountry, countries]);

  return (
    <EntityFormPage
      title={form.isNew
        ? (isClient ? t('Backoffice.CreateNewClient') : t('Backoffice.CreateNewUser'))
        : `${t('Backoffice.Edit')} ${isClient ? t('Backoffice.Client') : t('Backoffice.User')}`}
      subtitle={isClient ? t('Backoffice.Clients') : t('Backoffice.Users')}
      backTo={backTo}
      loading={form.loading}
      saving={form.saving}
      message={form.message}
      validationErrors={form.validationErrors}
      onSubmit={form.submit}
      onCancel={form.cancel}
    >
      <div className="form-grid">
        <div className="form-field">
          <label>{t('Backoffice.Name')} <span className="text-danger">*</span></label>
          <input className="form-control" value={form.form.name || ''} onChange={e => form.setField('name', e.target.value)} />
        </div>
        <div className="form-field">
          <label>{t('Backoffice.LastName')}</label>
          <input className="form-control" value={form.form.lastName || ''} onChange={e => form.setField('lastName', e.target.value)} />
        </div>
        <div className="form-field">
          <label>{t('Backoffice.Email')} <span className="text-danger">*</span></label>
          <input type="email" className="form-control" value={form.form.email || ''} onChange={e => form.setField('email', e.target.value)} />
        </div>
        <div className="form-field">
          <label>
            {form.isNew ? t('Backoffice.Password') : t('Backoffice.NewPassword')}
            {form.isNew && <span className="text-danger"> *</span>}
          </label>
          <input
            type="password"
            className="form-control"
            autoComplete="new-password"
            value={form.form.hash || ''}
            onChange={e => form.setField('hash', e.target.value)}
            placeholder={form.isNew ? '' : t('Backoffice.LeaveBlank')}
          />
        </div>
        <div className="form-field">
          <label>{t('Backoffice.Phone')} {!isClient && <span className="text-danger">*</span>}</label>
          <input className="form-control" value={form.form.phone || ''} onChange={e => form.setField('phone', e.target.value)} />
        </div>
        <div className="form-field full">
          <label>{t('Backoffice.Address')} {!isClient && <span className="text-danger">*</span>}</label>
          <input className="form-control" value={form.form.address || ''} onChange={e => form.setField('address', e.target.value)} />
        </div>
        <div className="form-field">
          <label>{t('Backoffice.BirthDate')}</label>
          <input type="date" className="form-control" max={maxBirthDate(18)} value={form.form.birthDate || ''} onChange={e => form.setField('birthDate', e.target.value)} />
        </div>
        <div className="form-field">
          <label>{t('Backoffice.BirthTime')}</label>
          <input type="time" className="form-control" value={form.form.birthTime || ''} onChange={e => form.setField('birthTime', e.target.value)} />
        </div>
        <div className="form-field">
          <label>{t('Backoffice.BirthCountry')}</label>
          <select
            className="form-control"
            value={form.form.birthCountry || ''}
            onChange={e => {
              form.setField('birthCountry', e.target.value);
              form.setField('birthCity', '');
            }}
          >
            <option value="">{t('Backoffice.SelectCountry')}</option>
            {countries.map(country => (
              <option key={country.code} value={country.name}>{country.name}</option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label>{t('Backoffice.BirthCity')}</label>
          <select
            className="form-control"
            value={form.form.birthCity || ''}
            disabled={!form.form.birthCountry || loadingCities}
            onChange={e => form.setField('birthCity', e.target.value)}
          >
            <option value="">
              {loadingCities ? t('Backoffice.LoadingCities') : t('Backoffice.SelectCity')}
            </option>
            {cities.map(city => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label>{t('Backoffice.Role')}</label>
          <input
            className="form-control"
            value={isClient ? t('Backoffice.RoleUser') : t('Backoffice.RoleAdmin')}
            disabled
            readOnly
          />
        </div>
      </div>

      <div className="form-section">
        <label className="checkbox-field">
          <input type="checkbox" checked={form.form.is_active ?? true} onChange={e => form.setField('is_active', e.target.checked)} />
          {t('Backoffice.Active')}
        </label>
        {!isClient && (
          <p className="entity-form-subtitle" style={{ marginTop: 10 }}>
            <i className="fas fa-info-circle" /> {t('Backoffice.AdminRoleHint')}
          </p>
        )}
      </div>
    </EntityFormPage>
  );
}
