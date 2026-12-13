import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import mediaService, { type MediaAsset, type MediaEntityType, mediaUrl } from '../services/media.service';
import './MediaUploader.css';

interface MediaUploaderProps {
  entityType: MediaEntityType;
  entityId?: number;
  value?: string[];
  onChange: (urls: string[]) => void;
  /** IDs de archivos subidos antes de guardar un registro nuevo. */
  onPendingChange?: (assetIds: number[]) => void;
  label?: string;
  hint?: string;
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean)));
}

export default function MediaUploader({
  entityType,
  entityId,
  value,
  onChange,
  onPendingChange,
  label,
  hint,
}: MediaUploaderProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [assets, setAssets] = useState<Record<string, MediaAsset>>({});
  const [pending, setPending] = useState<MediaAsset[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  const valueList = useMemo(() => unique(value || []), [value]);

  useEffect(() => {
    let active = true;
    if (!entityId) {
      setAssets({});
      return;
    }

    mediaService.getAll({ entityType, entityId, limit: 500 })
      .then(res => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        const map: Record<string, MediaAsset> = {};
        list.forEach((asset: MediaAsset) => { map[asset.url] = asset; });
        setAssets(map);
      })
      .catch(() => { /* la galería del registro sigue disponible */ });

    return () => { active = false; };
  }, [entityType, entityId]);

  const urls = useMemo(
    () => unique([...valueList, ...Object.keys(assets)]),
    [valueList, assets],
  );

  const emit = (nextUrls: string[]) => {
    onChange(unique(nextUrls));
  };

  const uploadFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter(file => file.type.startsWith('image/'));
    if (!list.length) return;

    setUploading(true);
    setError('');
    try {
      const uploaded: MediaAsset[] = [];
      for (const file of list) {
        const asset = await mediaService.upload(file, {
          folder: entityType,
          entityType: entityId ? entityType : undefined,
          entityId,
        });
        uploaded.push(asset);
      }

      const nextAssets = { ...assets };
      uploaded.forEach(asset => { nextAssets[asset.url] = asset; });
      setAssets(nextAssets);
      emit([...urls, ...uploaded.map(asset => asset.url)]);

      if (!entityId) {
        const nextPending = [...pending, ...uploaded];
        setPending(nextPending);
        onPendingChange?.(nextPending.map(asset => asset.id));
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || t('Backoffice.Error'));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) uploadFiles(event.target.files);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer.files?.length) uploadFiles(event.dataTransfer.files);
  };

  const remove = async (url: string) => {
    const asset = assets[url];
    setError('');
    try {
      if (asset) {
        await mediaService.remove(asset.id);
        setAssets(prev => {
          const next = { ...prev };
          delete next[url];
          return next;
        });
        if (!entityId) {
          const nextPending = pending.filter(item => item.id !== asset.id);
          setPending(nextPending);
          onPendingChange?.(nextPending.map(item => item.id));
        }
      }
      emit(urls.filter(item => item !== url));
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || t('Backoffice.Error'));
    }
  };

  return (
    <div className="media-uploader">
      <div className="media-uploader-head">
        <div>
          <label className="media-uploader-label">{label || t('Backoffice.Images')}</label>
          <p className="media-uploader-hint">{hint || t('Backoffice.ImagesHint')}</p>
        </div>
        <span className="media-uploader-count">{urls.length}</span>
      </div>

      {error && <div className="alert alert-danger media-uploader-error">{error}</div>}

      <div
        className={`media-uploader-drop ${uploading ? 'is-uploading' : ''}`}
        onDragOver={event => event.preventDefault()}
        onDrop={handleDrop}
        onClick={() => !uploading && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click(); }}
      >
        {uploading ? (
          <>
            <i className="fas fa-spinner fa-spin" />
            <span>{t('Backoffice.Uploading')}</span>
          </>
        ) : (
          <>
            <i className="fas fa-cloud-upload-alt" />
            <span>{t('Backoffice.UploadImages')}</span>
            <small>{t('Backoffice.UploadImagesHint')}</small>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: 'none' }}
          onChange={handleInput}
        />
      </div>

      {urls.length > 0 ? (
        <div className="media-uploader-grid">
          {urls.map((url, index) => (
            <figure key={url} className="media-uploader-item">
              {failed[url] ? (
                <div className="media-uploader-fallback">
                  <i className="fas fa-image" />
                </div>
              ) : (
                <img
                  src={mediaUrl(url)}
                  alt=""
                  loading="lazy"
                  onError={() => setFailed(prev => ({ ...prev, [url]: true }))}
                />
              )}
              {index === 0 && <span className="media-uploader-main">{t('Backoffice.MainImage')}</span>}
              <button
                type="button"
                className="media-uploader-remove"
                onClick={() => remove(url)}
                title={t('Backoffice.RemoveImage')}
                aria-label={t('Backoffice.RemoveImage')}
              >
                <i className="fas fa-times" />
              </button>
            </figure>
          ))}
        </div>
      ) : (
        <p className="media-uploader-empty">{t('Backoffice.NoImages')}</p>
      )}
    </div>
  );
}
