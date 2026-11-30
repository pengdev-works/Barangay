import { apiClient } from './client';
import { ApiResponse, User } from '../@types';

export interface LoginResponse {
  accessToken: string;
  user: User;
}

export const authApi = {
  login: async (email: string, password: string) => {
    const res = await apiClient.post<ApiResponse<LoginResponse>>('/auth/login', { email, password });
    return res.data.data;
  },
  register: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post<ApiResponse<{ user: User }>>('/auth/register', payload);
    return res.data;
  },
  refresh: async () => {
    const res = await apiClient.post<ApiResponse<LoginResponse>>('/auth/refresh');
    return res.data.data;
  },
  logout: async () => {
    await apiClient.post('/auth/logout');
  },
  me: async () => {
    const res = await apiClient.get<ApiResponse<User>>('/auth/me');
    return res.data.data;
  },
  updateProfile: async (payload: Record<string, unknown>) => {
    const res = await apiClient.patch<ApiResponse<User>>('/auth/me', payload);
    return res.data.data;
  },
  changePassword: async (currentPassword: string, newPassword: string) => {
    const res = await apiClient.patch<ApiResponse<null>>('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return res.data;
  },
  forgotPassword: async (email: string) => {
    const res = await apiClient.post<ApiResponse<{ message: string; devResetToken?: string }>>(
      '/auth/forgot-password',
      { email }
    );
    return res.data.data;
  },
  resetPassword: async (token: string, newPassword: string) => {
    const res = await apiClient.post<ApiResponse<null>>('/auth/reset-password', { token, newPassword });
    return res.data;
  },
};
