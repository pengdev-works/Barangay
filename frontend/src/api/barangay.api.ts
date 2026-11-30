import { apiClient } from './client';
import { ApiResponse, Barangay } from '../@types';

export const barangayApi = {
  getPublic: async () => {
    const res = await apiClient.get<ApiResponse<Barangay[]>>('/barangays/public');
    return res.data.data;
  },
  list: async (params?: Record<string, string | number | undefined>) => {
    const res = await apiClient.get<ApiResponse<Barangay[]>>('/barangays', { params });
    return res.data;
  },
  getOne: async (id: string) => {
    const res = await apiClient.get<ApiResponse<Barangay>>(`/barangays/${id}`);
    return res.data.data;
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post<ApiResponse<Barangay>>('/barangays', payload);
    return res.data.data;
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.patch<ApiResponse<Barangay>>(`/barangays/${id}`, payload);
    return res.data.data;
  },
  updateStatus: async (id: string, status: 'ACTIVE' | 'INACTIVE') => {
    const res = await apiClient.patch<ApiResponse<Barangay>>(`/barangays/${id}/status`, { status });
    return res.data.data;
  },
  assignOfficial: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.post<ApiResponse<unknown>>(`/barangays/${id}/officials`, payload);
    return res.data.data;
  },
};
