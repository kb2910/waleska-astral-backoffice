import api from './api';
import API_BASE from '../config/api';

/**
 * Los archivos subidos antes de este cambio se guardaron con una ruta
 * relativa; los nuevos ya vienen con la URL absoluta de la API.
 */
export function mediaUrl(url?: string | null): string {
  if (!url) return '';
  if (/^(https?:)?\/\//i.test(url) || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  const base = API_BASE.replace(/\/+$/, '');
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
}

export type MediaEntityType = 'service' | 'product' | 'promotion' | 'banner' | 'about';

export interface MediaAsset {
  id: number;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  alt?: string;
  folder?: string;
  entityType?: MediaEntityType | null;
  entityId?: number | null;
  sortOrder?: number;
  uploadedBy?: string;
  createdAt: string;
}

export interface UploadMediaOptions {
  folder?: string;
  alt?: string;
  entityType?: MediaEntityType;
  entityId?: number;
}

class MediaService {
  async getAll(params?: {
    page?: number;
    limit?: number;
    folder?: string;
    entityType?: MediaEntityType;
    entityId?: number;
  }) {
    const { data } = await api.get('/uploads', { params: { limit: 500, ...params } });
    return data;
  }

  async upload(file: File, options: UploadMediaOptions = {}) {
    const formData = new FormData();
    formData.append('file', file);
    const params: Record<string, string> = {};
    if (options.folder) params.folder = options.folder;
    if (options.alt) params.alt = options.alt;
    if (options.entityType) params.entityType = options.entityType;
    if (options.entityId) params.entityId = String(options.entityId);
    const { data } = await api.post('/uploads', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      params,
    });
    return data as MediaAsset;
  }

  async attach(assetIds: number[], entityType: MediaEntityType, entityId: number) {
    const { data } = await api.post('/uploads/attach', { assetIds, entityType, entityId });
    return Array.isArray(data) ? data as MediaAsset[] : [];
  }

  async detach(id: number) {
    const { data } = await api.patch(`/uploads/${id}/detach`);
    return data as MediaAsset;
  }

  async remove(id: number) {
    await api.delete(`/uploads/${id}`);
  }
}

export default new MediaService();
