import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { User, LoginForm, RegisterForm } from '../types';
import { authApi } from '../services/api';
import { isApiMode } from '../config/api';
import { ApiError } from '../services/api';

interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginForm) => Promise<{ success: boolean; error?: string }>;
  register: (userData: RegisterForm) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<{ success: boolean; error?: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  checkAuth: () => Promise<void>;
}

// 本地存储相关函数
const USERS_STORAGE_KEY = 'diary_users';
const PASSWORDS_STORAGE_KEY = 'diary_passwords';

const getStoredUsers = (): User[] => {
  try {
    const users = localStorage.getItem(USERS_STORAGE_KEY);
    return users ? JSON.parse(users) : [];
  } catch {
    return [];
  }
};

const getStoredPasswords = (): Record<string, string> => {
  try {
    const passwords = localStorage.getItem(PASSWORDS_STORAGE_KEY);
    return passwords ? JSON.parse(passwords) : {};
  } catch {
    return {};
  }
};

const saveUser = (user: User, password: string) => {
  const users = getStoredUsers();
  const passwords = getStoredPasswords();
  
  users.push(user);
  passwords[user.email] = password;
  
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  localStorage.setItem(PASSWORDS_STORAGE_KEY, JSON.stringify(passwords));
};

const updateUser = (updatedUser: User) => {
  const users = getStoredUsers();
  const userIndex = users.findIndex(u => u.id === updatedUser.id);
  
  if (userIndex !== -1) {
    users[userIndex] = updatedUser;
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  }
};

// 验证函数
const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const isValidPassword = (password: string): boolean => {
  return password.length >= 6;
};

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => {
      // 监听token失效事件
      if (typeof window !== 'undefined') {
        window.addEventListener('auth-token-invalid', () => {
          set({ 
            user: null, 
            isAuthenticated: false, 
            isLoading: false 
          });
        });
      }
      
      return {
        user: null,
        isAuthenticated: false,
        isLoading: false,

        login: async (credentials: LoginForm) => {
          set({ isLoading: true });
          
          try {
            if (isApiMode()) {
              // API模式：调用后端API
              const response = await authApi.login({
                email: credentials.email,
                password: credentials.password
              });
              
              if (response.success && response.data?.user) {
                set({ 
                  user: response.data.user, 
                  isAuthenticated: true, 
                  isLoading: false 
                });
                return { success: true };
              } else {
                set({ isLoading: false });
                return { success: false, error: response.error || 'auth.loginError' };
              }
            } else {
              // 本地模式：使用原有逻辑
              await new Promise(resolve => setTimeout(resolve, 500));
              
              const { email, password, rememberMe } = credentials;
              
              if (!isValidEmail(email)) {
                set({ isLoading: false });
                return { success: false, error: 'auth.invalidEmail' };
              }
              
              const users = getStoredUsers();
              const passwords = getStoredPasswords();
              
              const user = users.find(u => u.email === email);
              
              if (!user || passwords[email] !== password) {
                set({ isLoading: false });
                return { success: false, error: 'auth.invalidCredentials' };
              }
              
              set({ 
                user, 
                isAuthenticated: true, 
                isLoading: false 
              });
              
              return { success: true };
            }
          } catch (error) {
            set({ isLoading: false });
            if (error instanceof ApiError) {
              return { success: false, error: error.message };
            }
            return { success: false, error: 'auth.loginError' };
          }
        },

        register: async (userData: RegisterForm) => {
          set({ isLoading: true });
          
          try {
            const { username, email, password, confirmPassword } = userData;
            
            // 前端验证（API模式和本地模式都需要）
            if (!username.trim()) {
              set({ isLoading: false });
              return { success: false, error: 'auth.usernameRequired' };
            }
            
            if (!isValidEmail(email)) {
              set({ isLoading: false });
              return { success: false, error: 'auth.invalidEmail' };
            }
            
            if (!isValidPassword(password)) {
              set({ isLoading: false });
              return { success: false, error: 'auth.weakPassword' };
            }
            
            if (password !== confirmPassword) {
              set({ isLoading: false });
              return { success: false, error: 'auth.passwordMismatch' };
            }
            
            if (isApiMode()) {
              // API模式：调用后端API
              const response = await authApi.register({
                username,
                email,
                password
              });
              
              if (response.success && response.data) {
                set({ 
                  user: response.data.user, 
                  isAuthenticated: true, 
                  isLoading: false 
                });
                return { success: true };
              } else {
                set({ isLoading: false });
                return { success: false, error: response.error || 'auth.registerError' };
              }
            } else {
              // 本地模式：使用原有逻辑
              await new Promise(resolve => setTimeout(resolve, 500));
              
              const users = getStoredUsers();
              
              if (users.some(u => u.email === email)) {
                set({ isLoading: false });
                return { success: false, error: 'auth.emailExists' };
              }
              
              if (users.some(u => u.username === username)) {
                set({ isLoading: false });
                return { success: false, error: 'auth.usernameExists' };
              }
              
              const newUser: User = {
                id: `user-${Date.now()}`,
                username,
                email,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              };
              
              saveUser(newUser, password);
              
              set({ 
                user: newUser, 
                isAuthenticated: true, 
                isLoading: false 
              });
              
              return { success: true };
            }
          } catch (error) {
            set({ isLoading: false });
            if (error instanceof ApiError) {
              return { success: false, error: error.message };
            }
            return { success: false, error: 'auth.registerError' };
          }
        },

        logout: async () => {
          if (isApiMode()) {
            try {
              await authApi.logout();
            } catch (error) {
              // 即使API调用失败，也要清除本地状态
              console.warn('Logout API call failed:', error);
            }
          }
          
          set({ 
            user: null, 
            isAuthenticated: false, 
            isLoading: false 
          });
        },

        updateProfile: async (updates: Partial<User>) => {
          const { user } = get();
          if (!user) {
            return { success: false, error: 'auth.notAuthenticated' };
          }
          
          set({ isLoading: true });
          
          try {
            if (isApiMode()) {
              // API模式：调用后端API
              const response = await authApi.updateProfile({
                username: updates.username || user.username,
                email: updates.email || user.email
              });
              
              if (response.success && response.data) {
                set({ 
                  user: response.data.user, 
                  isLoading: false 
                });
                return { success: true };
              } else {
                set({ isLoading: false });
                return { success: false, error: response.error || 'auth.updateError' };
              }
            } else {
              // 本地模式：使用原有逻辑
              await new Promise(resolve => setTimeout(resolve, 300));
              
              const updatedUser: User = {
                ...user,
                ...updates,
                updatedAt: new Date().toISOString()
              };
              
              updateUser(updatedUser);
              
              set({ 
                user: updatedUser, 
                isLoading: false 
              });
              
              return { success: true };
            }
          } catch (error) {
            set({ isLoading: false });
            if (error instanceof ApiError) {
              return { success: false, error: error.message };
            }
            return { success: false, error: 'auth.updateError' };
          }
        },

        changePassword: async (currentPassword: string, newPassword: string) => {
          const { user } = get();
          if (!user) {
            return { success: false, error: 'auth.notAuthenticated' };
          }
          
          set({ isLoading: true });
          
          try {
            // 验证新密码强度（API模式和本地模式都需要）
            if (!isValidPassword(newPassword)) {
              set({ isLoading: false });
              return { success: false, error: 'auth.weakPassword' };
            }
            
            if (isApiMode()) {
              // API模式：调用后端API
              const response = await authApi.changePassword({
                currentPassword,
                newPassword
              });
              
              if (response.success) {
                set({ isLoading: false });
                return { success: true };
              } else {
                set({ isLoading: false });
                return { success: false, error: response.error || 'auth.passwordChangeError' };
              }
            } else {
              // 本地模式：使用原有逻辑
              await new Promise(resolve => setTimeout(resolve, 300));
              
              const passwords = getStoredPasswords();
              
              if (passwords[user.email] !== currentPassword) {
                set({ isLoading: false });
                return { success: false, error: 'auth.incorrectPassword' };
              }
              
              passwords[user.email] = newPassword;
              localStorage.setItem(PASSWORDS_STORAGE_KEY, JSON.stringify(passwords));
              
              set({ isLoading: false });
              return { success: true };
            }
          } catch (error) {
            set({ isLoading: false });
            if (error instanceof ApiError) {
              return { success: false, error: error.message };
            }
            return { success: false, error: 'auth.passwordChangeError' };
          }
        },

        checkAuth: async () => {
          // 这个方法在持久化中间件恢复状态时会自动调用
          const { user, isAuthenticated } = get();
          
          if (isApiMode() && isAuthenticated && user) {
            try {
              // 在API模式下验证token有效性
              const response = await authApi.verifyToken();
              
              if (!response.success) {
                // Token无效，清除认证状态
                set({ 
                  user: null, 
                  isAuthenticated: false, 
                  isLoading: false 
                });
                // 清除存储的token
                localStorage.removeItem('auth_token');
              }
            } catch (error) {
              // Token验证失败，清除认证状态
              console.warn('Token verification failed:', error);
              set({ 
                user: null, 
                isAuthenticated: false, 
                isLoading: false 
              });
              // 清除存储的token
              localStorage.removeItem('auth_token');
            }
          }
        }
      };
    },
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ 
        user: state.user, 
        isAuthenticated: state.isAuthenticated 
      })
    }
  )
);