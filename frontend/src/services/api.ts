// API服务层
// 实现所有API调用方法

import { apiConfig, getApiUrl, ApiResponse, AuthResponse, PaginatedResponse, ApiError, RequestConfig } from '../config/api';
import { DiaryEntry } from '../types';

// 获取存储的token
const getAuthToken = (): string | null => {
  return localStorage.getItem('auth_token');
};

// 设置认证token
const setAuthToken = (token: string): void => {
  localStorage.setItem('auth_token', token);
};

// 清除认证token
const clearAuthToken = (): void => {
  localStorage.removeItem('auth_token');
};

// 基础请求方法
const request = async <T = any>(
  endpoint: string,
  config: RequestConfig
): Promise<T> => {
  const url = getApiUrl(endpoint);
  const { method, headers = {}, body, requiresAuth = false } = config;

  // 设置默认headers
  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...headers
  };

  // 如果需要认证，添加Authorization header
  if (requiresAuth) {
    const token = getAuthToken();
    if (token) {
      defaultHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const requestOptions: RequestInit = {
    method,
    headers: defaultHeaders,
    body: body ? JSON.stringify(body) : undefined
  };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), apiConfig.timeout);

    const response = await fetch(url, {
      ...requestOptions,
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      
      // 处理认证相关错误
      if (response.status === 401 || errorData.code === 'TOKEN_MISSING' || errorData.code === 'TOKEN_INVALID') {
        // 清除认证状态
        clearAuthToken();
        // 通知认证store清除状态
        window.dispatchEvent(new CustomEvent('auth-token-invalid'));
      }
      
      throw new ApiError(
        errorData.message || `HTTP ${response.status}: ${response.statusText}`,
        errorData.code,
        response.status
      );
    }

    return await response.json();
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new ApiError('请求超时', 'TIMEOUT');
      }
      throw new ApiError(error.message, 'NETWORK_ERROR');
    }
    
    throw new ApiError('未知错误', 'UNKNOWN_ERROR');
  }
};

// 带重试的请求方法
const requestWithRetry = async <T = any>(
  endpoint: string,
  config: RequestConfig,
  retries = apiConfig.retryAttempts
): Promise<T> => {
  try {
    return await request<T>(endpoint, config);
  } catch (error) {
    if (retries > 0 && error instanceof ApiError && error.code === 'NETWORK_ERROR') {
      await new Promise(resolve => setTimeout(resolve, 1000)); // 等待1秒后重试
      return requestWithRetry<T>(endpoint, config, retries - 1);
    }
    throw error;
  }
};

// 认证API
export const authApi = {
  // 验证token有效性
  verifyToken: async (): Promise<AuthResponse> => {
    return requestWithRetry<AuthResponse>('/auth/verify', {
      method: 'GET',
      requiresAuth: true
    });
  },

  // 用户注册
  register: async (userData: {
    username: string;
    email: string;
    password: string;
  }): Promise<AuthResponse> => {
    return requestWithRetry<AuthResponse>('/auth/register', {
      method: 'POST',
      body: userData
    });
  },

  // 用户登录
  login: async (credentials: {
    email: string;
    password: string;
  }): Promise<AuthResponse> => {
    const response = await requestWithRetry<AuthResponse>('/auth/login', {
      method: 'POST',
      body: credentials
    });
    
    // 登录成功后保存token
    if (response.success && response.data?.token) {
      setAuthToken(response.data.token);
    }
    
    return response;
  },

  // 用户登出
  logout: async (): Promise<void> => {
    clearAuthToken();
    // 如果后端有登出接口，可以在这里调用
    // await requestWithRetry('/auth/logout', { method: 'POST', requiresAuth: true });
  },

  // 更新用户资料
  updateProfile: async (profileData: {
    username: string;
    email: string;
  }): Promise<AuthResponse> => {
    return requestWithRetry<AuthResponse>('/auth/profile', {
      method: 'PUT',
      body: profileData,
      requiresAuth: true
    });
  },

  // 修改密码
  changePassword: async (passwordData: {
    currentPassword: string;
    newPassword: string;
  }): Promise<ApiResponse> => {
    return requestWithRetry<ApiResponse>('/auth/change-password', {
      method: 'PUT',
      body: passwordData,
      requiresAuth: true
    });
  }
};

// 日记条目API
export const entriesApi = {
  // 获取用户的所有日记条目
  getEntries: async (params?: {
    page?: number;
    limit?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<PaginatedResponse<DiaryEntry>> => {
    const searchParams = new URLSearchParams();
    
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    if (params?.startDate) searchParams.append('startDate', params.startDate);
    if (params?.endDate) searchParams.append('endDate', params.endDate);
    
    const queryString = searchParams.toString();
    const endpoint = queryString ? `/entries?${queryString}` : '/entries';
    
    return requestWithRetry<PaginatedResponse<DiaryEntry>>(endpoint, {
      method: 'GET',
      requiresAuth: true
    });
  },

  // 创建新的日记条目
  createEntry: async (entryData: {
    emotion: string;
    content: string;
    date: string;
    tags?: string[];
  }): Promise<ApiResponse<DiaryEntry>> => {
    return requestWithRetry<ApiResponse<DiaryEntry>>('/entries', {
      method: 'POST',
      body: entryData,
      requiresAuth: true
    });
  },

  // 更新日记条目
  updateEntry: async (id: string, entryData: {
    emotion?: string;
    content?: string;
    tags?: string[];
  }): Promise<ApiResponse<DiaryEntry>> => {
    return requestWithRetry<ApiResponse<DiaryEntry>>(`/entries/${id}`, {
      method: 'PUT',
      body: entryData,
      requiresAuth: true
    });
  },

  // 删除日记条目
  deleteEntry: async (id: string): Promise<ApiResponse> => {
    return requestWithRetry<ApiResponse>(`/entries/${id}`, {
      method: 'DELETE',
      requiresAuth: true
    });
  }
};

// 导出所有API方法
export const api = {
  auth: authApi,
  entries: entriesApi
};

// 导出工具方法
export {
  getAuthToken,
  setAuthToken,
  clearAuthToken,
  ApiError
};

export default api;