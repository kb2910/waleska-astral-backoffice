import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import EntityFormPage from '../../components/EntityFormPage';
import MediaUploader from '../../components/MediaUploader';
import { useEntityForm } from '../../hooks/useEntityForm';
import promotionService, { type Promotion } from '../../services/promotion.service';
import productService, { type Product } from '../../services/product.service';
import serviceService, { type ServiceEntity } from '../../services/service.service';
import mediaService from '../../services/media.service';
import { todayLocalDate } from '../../utils/date';

const emptyPromotion = (): Partial<Promotion> => ({
  code: '', title: '', language: 'es', discountType: 'percentage',
  discountValue: 0, minPurchase: 0, maxUses: 0, startDate: '',
  endDate: '', bannerImageUrl: '', isActive: true,
  applicableProductIds: [], applicableServiceIds: [],
});

export default function PromotionFormPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [pendingMedia, setPendingMedia] = useState<number[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<ServiceEntity[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');

  useEffect(() => {
    let active = true;
    productService.getAll({ limit: 500 })
      .then(res => {
        if (!active) return;
        setProducts(Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []);
      })
      .catch(() => { /* la promoción puede guardarse sin asociaciones */ });

    serviceService.getAll({ limit: 500 })
      .then(res => {
        if (!active) return;
        setServices(Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []);
      })
      .catch(() => { /* idem */ });

    return () => { active = false; };
  }, []);

  const form = useEntityForm<Promotion>({
    service: promotionService,
    id,
    empty: emptyPromotion,
    backTo: '/promotions',
    createdMessage: t('Backoffice.Created'),
    updatedMessage: t('Backoffice.Updated'),
    errorMessage: t('Backoffice.Error'),
    validate: current => {
      const errors: string[] = [];
      const today = todayLocalDate();
      if (!current.startDate?.trim()) {
        errors.push(t('Backoffice.StartDateRequired'));
      } else if (current.startDate < today) {
        errors.push(t('Backoffice.PromotionStartDatePast'));
      }
      if (!current.endDate?.trim()) {
        errors.push(t('Backoffice.EndDateRequired'));
      } else if (current.endDate < today) {
        errors.push(t('Backoffice.PromotionEndDatePast'));
      }
      if (current.startDate && current.endDate && current.endDate < current.startDate) {
        errors.push(t('Backoffice.PromotionEndBeforeStart'));
      }
      return errors;
    },
    afterSave: async saved => {
      if (pendingMedia.length) {
        await mediaService.attach(pendingMedia, 'promotion', saved.id);
        setPendingMedia([]);
      }
    },
  });

  const selectedProductIds = form.form.applicableProductIds || [];
  const selectedServiceIds = form.form.applicableServiceIds || [];

  const toggleTarget = (
    field: 'applicableProductIds' | 'applicableServiceIds',
    itemId: number,
  ) => {
    const current = (form.form[field] as number[] | undefined) || [];
    form.setField(
      field,
      current.includes(itemId) ? current.filter(id => id !== itemId) : [...current, itemId],
    );
  };

  const productTerm = productSearch.trim().toLowerCase();
  const serviceTerm = serviceSearch.trim().toLowerCase();
  const filteredProducts = products.filter(product =>
    `${product.name || ''} ${product.language || ''}`.toLowerCase().includes(productTerm),
  );
  const filteredServices = services.filter(service =>
    `${service.title || ''} ${service.language || ''}`.toLowerCase().includes(serviceTerm),
  );

  return (
    <EntityFormPage
      title={form.isNew ? t('Backoffice.CreateNewPromotion') : `${t('Backoffice.Edit')} ${t('Backoffice.Promotion')}`}
      subtitle={t('Backoffice.Promotions')}
      backTo="/promotions"
      loading={form.loading}
      saving={form.saving}
      message={form.message}
      validationErrors={form.validationErrors}
      onSubmit={form.submit}
      onCancel={form.cancel}
    >
      <div className="form-grid">
        <div className="form-field">
          <label>{t('Backoffice.Code')}</label>
          <input className="form-control" value={form.form.code || ''} onChange={e => form.setField('code', e.target.value)} placeholder="e.g. LUNA20" />
        </div>
        <div className="form-field">
          <label>{t('Backoffice.Title')}</label>
          <input className="form-control" value={form.form.title || ''} onChange={e => form.setField('title', e.target.value)} />
        </div>
        <div className="form-field">
          <label>{t('Backoffice.Language')}</label>
          <select className="form-control" value={form.form.language || 'es'} onChange={e => form.setField('language', e.target.value)}>
            <option value="es">Español</option>
            <option value="en">English</option>
          </select>
        </div>
        <div className="form-field">
          <label>{t('Backoffice.DiscountType')}</label>
          <select className="form-control" value={form.form.discountType || 'percentage'} onChange={e => form.setField('discountType', e.target.value)}>
            <option value="percentage">{t('Backoffice.Percentage')}</option>
            <option value="fixed">{t('Backoffice.Fixed')}</option>
          </select>
        </div>
        <div className="form-field">
          <label>{t('Backoffice.DiscountValue')}</label>
          <input type="number" className="form-control" value={form.form.discountValue ?? 0} onChange={e => form.setField('discountValue', parseFloat(e.target.value) || 0)} />
        </div>
        <div className="form-field">
          <label>{t('Backoffice.MinPurchase')}</label>
          <input type="number" className="form-control" value={form.form.minPurchase ?? 0} onChange={e => form.setField('minPurchase', parseFloat(e.target.value) || 0)} />
        </div>
        <div className="form-field">
          <label>{t('Backoffice.MaxUses')}</label>
          <input type="number" className="form-control" value={form.form.maxUses ?? 0} onChange={e => form.setField('maxUses', parseInt(e.target.value) || 0)} />
        </div>
        <div className="form-field">
          <label>{t('Backoffice.StartDate')}</label>
          <input type="date" className="form-control" min={todayLocalDate()} value={form.form.startDate || ''} onChange={e => form.setField('startDate', e.target.value)} />
        </div>
        <div className="form-field">
          <label>{t('Backoffice.EndDate')}</label>
          <input type="date" className="form-control" min={form.form.startDate || todayLocalDate()} value={form.form.endDate || ''} onChange={e => form.setField('endDate', e.target.value)} />
        </div>
      </div>

      <div className="form-section">
        <div className="form-section-title"><i className="fas fa-bullseye" /> {t('Backoffice.AppliesTo')}</div>
        <p className="promotion-targets-hint">{t('Backoffice.AppliesToHint')}</p>
        <div className="promotion-targets">
          <div className="promotion-target-panel">
            <div className="promotion-target-head">
              <span><i className="fas fa-box" /> {t('Backoffice.Products')}</span>
              <span className="promotion-target-count">{selectedProductIds.length}</span>
            </div>
            <input
              className="form-control"
              placeholder={t('Backoffice.SearchProducts')}
              value={productSearch}
              onChange={e => setProductSearch(e.target.value)}
            />
            <div className="promotion-target-list">
              {filteredProducts.map(product => (
                <label key={product.id} className="promotion-target-option">
                  <input
                    type="checkbox"
                    checked={selectedProductIds.includes(product.id)}
                    onChange={() => toggleTarget('applicableProductIds', product.id)}
                  />
                  <span className="promotion-target-name">{product.name}</span>
                  {product.language && <small>{product.language.toUpperCase()}</small>}
                </label>
              ))}
              {filteredProducts.length === 0 && (
                <p className="promotion-target-empty">{t('Backoffice.NoProducts')}</p>
              )}
            </div>
          </div>

          <div className="promotion-target-panel">
            <div className="promotion-target-head">
              <span><i className="fas fa-concierge-bell" /> {t('Backoffice.Services')}</span>
              <span className="promotion-target-count">{selectedServiceIds.length}</span>
            </div>
            <input
              className="form-control"
              placeholder={t('Backoffice.SearchServices')}
              value={serviceSearch}
              onChange={e => setServiceSearch(e.target.value)}
            />
            <div className="promotion-target-list">
              {filteredServices.map(service => (
                <label key={service.id} className="promotion-target-option">
                  <input
                    type="checkbox"
                    checked={selectedServiceIds.includes(service.id)}
                    onChange={() => toggleTarget('applicableServiceIds', service.id)}
                  />
                  <span className="promotion-target-name">{service.title}</span>
                  {service.language && <small>{service.language.toUpperCase()}</small>}
                </label>
              ))}
              {filteredServices.length === 0 && (
                <p className="promotion-target-empty">{t('Backoffice.NoServices')}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="form-section">
        <div className="form-section-title"><i className="fas fa-images" /> {t('Backoffice.Images')}</div>
        <MediaUploader
          entityType="promotion"
          entityId={form.form.id}
          value={form.form.bannerImageUrl ? [form.form.bannerImageUrl] : []}
          onChange={urls => form.setField('bannerImageUrl', urls[0] || '')}
          onPendingChange={setPendingMedia}
          hint={t('Backoffice.ImagesMainHint')}
        />
      </div>

      <div className="form-section">
        <label className="checkbox-field">
          <input type="checkbox" checked={form.form.isActive ?? true} onChange={e => form.setField('isActive', e.target.checked)} />
          {t('Backoffice.Active')}
        </label>
      </div>
    </EntityFormPage>
  );
}
