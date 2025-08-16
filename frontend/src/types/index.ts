// 情绪类型定义
export interface Emotion {
  id: string;
  name: string;
  emoji: string;
  color: string;
  intensity?: number; // 1-5 强度等级
}

// 日记记录类型
export interface DiaryEntry {
  id: string;
  userId: string; // 关联用户ID
  date: string; // YYYY-MM-DD 格式
  emotion: Emotion;
  content: string;
  photos?: string[]; // 照片URL数组
  audio?: string; // 录音URL
  createdAt: string;
  updatedAt: string;
}

// 情绪统计数据
export interface EmotionStats {
  emotion: Emotion;
  count: number;
  percentage: number;
}

// 词云数据
export interface WordCloudData {
  text: string;
  value: number;
  color?: string;
}

// 情绪趋势数据点
export interface EmotionTrendPoint {
  date: string;
  emotion: string;
  intensity: number;
  emotionId: string;
}

// 预定义情绪列表
export const EMOTIONS: Emotion[] = [
  {
    id: 'happy',
    name: '开心',
    emoji: '😊',
    color: '#FFE4E1'
  },
  {
    id: 'sad',
    name: '难过',
    emoji: '😢',
    color: '#E6E0F8'
  },
  {
    id: 'anxious',
    name: '焦虑',
    emoji: '😰',
    color: '#FFE4B5'
  },
  {
    id: 'calm',
    name: '平静',
    emoji: '😌',
    color: '#E0F8E6'
  },
  {
    id: 'angry',
    name: '愤怒',
    emoji: '😠',
    color: '#FFB6C1'
  },
  {
    id: 'excited',
    name: '兴奋',
    emoji: '🤩',
    color: '#E3F2FD'
  },
  {
    id: 'lonely',
    name: '孤独',
    emoji: '😔',
    color: '#F0F0F0'
  },
  {
    id: 'grateful',
    name: '感恩',
    emoji: '🙏',
    color: '#F8E6E0'
  }
];

// 用户类型定义
export interface User {
  id: string;
  username: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

// 用户认证状态
export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// 登录表单数据
export interface LoginForm {
  email: string;
  password: string;
  rememberMe: boolean;
}

// 注册表单数据
export interface RegisterForm {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}