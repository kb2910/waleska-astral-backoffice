import api from './api';

export type CommentStatus = 'pending' | 'approved' | 'rejected';

export interface CommentItem {
  id: number;
  name: string;
  email?: string | null;
  content: string;
  rating?: number | null;
  language: string;
  status: CommentStatus;
  approvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

class CommentService {
  async getAll(params?: { page?: number; limit?: number; status?: CommentStatus }) {
    const { data } = await api.get('/comments', { params: { limit: 500, ...params } });
    return data;
  }

  async approve(id: number) {
    const { data } = await api.patch(`/comments/${id}/approve`);
    return data as CommentItem;
  }

  async reject(id: number) {
    const { data } = await api.patch(`/comments/${id}/reject`);
    return data as CommentItem;
  }

  async remove(id: number) {
    await api.delete(`/comments/${id}`);
  }
}

export default new CommentService();
