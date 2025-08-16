// API配置文件
// 从全局配置文件读取存储模式和API设置

export type ApiMode = 'local' | 'api';

export interface ApiConfig {
  mode: ApiMode;
  baseUrl: string;
  timeout: number;
  retryAttempts: number;
}

export interface AppConfig {
  storage: {
    mode: ApiMode;
    description: string;
  };
  api: {
    baseUrl: string;
    timeout: number;
    retryAttempts: number;
    description: string;
  };
  app: {
    name: string;
    version: string;
    description: string;
  };
}

// 默认配置（作为fallback）
const defaultConfig: ApiConfig = {
  mode: 'local',
  baseUrl: 'http://localhost:3000/api',
  timeout: 10000,
  retryAttempts: 3
};

// 从config.json读取配置
let globalConfig: AppConfig | null = null;

const loadGlobalConfig = async (): Promise<AppConfig> => {
  if (globalConfig) {
    return globalConfig;
  }
  
  try {
    const response = await fetch('/config.json');
    if (!response.ok) {
      throw new Error(`Failed to load config: ${response.status}`);
    }
    globalConfig = await response.json();
    return globalConfig;
  } catch (error) {
    console.warn('Failed to load global config, using defaults:', error);
    // 返回默认配置结构
    globalConfig = {
      storage: {
        mode: defaultConfig.mode,
        description: 'Default storage mode'
      },
      api: {
        baseUrl: defaultConfig.baseUrl,
        timeout: defaultConfig.timeout,
        retryAttempts: defaultConfig.retryAttempts,
        description: 'Default API configuration'
      },
      app: {
        name: '情绪疗愈日记',
        version: '1.0.0',
        description: 'Default app configuration'
      }
    };
    return globalConfig;
  }
};

// 创建配置对象
export const apiConfig: ApiConfig = {
  get mode(): ApiMode {
    return globalConfig?.storage.mode || defaultConfig.mode;
  },
  get baseUrl(): string {
    return globalConfig?.api.baseUrl || defaultConfig.baseUrl;
  },
  get timeout(): number {
    return globalConfig?.api.timeout || defaultConfig.timeout;
  },
  get retryAttempts(): number {
    return globalConfig?.api.retryAttempts || defaultConfig.retryAttempts;
  }
};

// 初始化配置（在应用启动时调用）
export const initializeConfig = async (): Promise<void> => {
  await loadGlobalConfig();
};

// 获取完整的应用配置
export const getAppConfig = (): AppConfig | null => {
  return globalConfig;
};

// 检查是否使用API模式
export const isApiMode = () => apiConfig.mode === 'api';

// 辅助函数：检查是否为API模式
export const checkApiMode = () => {
  return apiConfig.mode === 'api';
};

// 检查是否使用本地模式
export const isLocalMode = () => apiConfig.mode === 'local';

// 获取完整的API URL
export const getApiUrl = (endpoint: string) => {
  if (!endpoint.startsWith('/')) {
    endpoint = '/' + endpoint;
  }
  return `${apiConfig.baseUrl}${endpoint}`;
};

// API响应类型定义
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  code?: string;
}

// 分页响应类型
export interface PaginatedResponse<T> {
  success: boolean;
  data: {
    entries: T[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
}

// 认证响应类型
export interface AuthResponse {
  success: boolean;
  data?: {
    user: {
      id: string;
      username: string;
      email: string;
      createdAt: string;
      updatedAt: string;
    };
    token?: string;
  };
  message?: string;
  error?: string;
}

// 错误类型
export class ApiError extends Error {
  public code?: string;
  public status?: number;

  constructor(message: string, code?: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }

  // 添加toString方法以确保正确的字符串表示
  toString(): string {
    return this.message;
  }

  // 添加toJSON方法以确保正确的JSON序列化
  toJSON(): object {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      status: this.status
    };
  }
}

// 请求配置类型
export interface RequestConfig {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  body?: any;
  requiresAuth?: boolean;
}

// 导出配置供其他模块使用
export default apiConfig;