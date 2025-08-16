import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { DiaryEntry, Emotion, EMOTIONS } from '../types';
import { format, subDays } from 'date-fns';
import { useAuthStore } from './authStore';
import { isApiMode } from '../config/api';
import { entriesApi, ApiError } from '../services/api';

interface DiaryStore {
  entries: DiaryEntry[];
  currentEntry: Partial<DiaryEntry> | null;
  isLoading: boolean;
  addEntry: (entry: Omit<DiaryEntry, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<{ success: boolean; error?: string }>;
  updateEntry: (id: string, entry: Partial<DiaryEntry>) => Promise<{ success: boolean; error?: string }>;
  deleteEntry: (id: string) => Promise<{ success: boolean; error?: string }>;
  getEntryByDate: (date: string) => DiaryEntry | undefined;
  setCurrentEntry: (entry: Partial<DiaryEntry> | null) => void;
  generateMockData: () => Promise<void>;
  getUserEntries: () => DiaryEntry[];
  clearUserData: () => void;
  loadUserEntries: () => Promise<{ success: boolean; error?: string }>;
}

// 生成模拟数据
const generateMockEntries = (userId: string): DiaryEntry[] => {
  const entries: DiaryEntry[] = [];
  const today = new Date();
  
  const mockContents = [
    '今天心情不错，工作顺利完成了一个重要项目。',
    '有点焦虑，明天有个重要的会议要准备。',
    '感觉很平静，在公园里散步了一个小时。',
    '今天遇到了一些挫折，但我相信明天会更好。',
    '非常兴奋！收到了心仪公司的面试邀请。',
    '有点疲惫，最近工作压力比较大。',
    '感恩今天和朋友们度过的美好时光。',
    '心情有些低落，需要给自己一些时间调整。',
    '今天学会了一个新技能，感觉很有成就感。',
    '阳光明媚的一天，心情也跟着明朗起来。'
  ];
  
  for (let i = 0; i < 15; i++) {
    const date = format(subDays(today, i), 'yyyy-MM-dd');
    const emotion = EMOTIONS[Math.floor(Math.random() * EMOTIONS.length)];
    const content = mockContents[Math.floor(Math.random() * mockContents.length)];
    
    entries.push({
      id: `entry-${userId}-${i}`,
      userId,
      date,
      emotion: {
        ...emotion,
        intensity: Math.floor(Math.random() * 5) + 1
      },
      content,
      createdAt: new Date(subDays(today, i)).toISOString(),
      updatedAt: new Date(subDays(today, i)).toISOString()
    });
  }
  
  return entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

export const useDiaryStore = create<DiaryStore>()(
  persist(
    (set, get) => ({
      entries: [],
      currentEntry: null,
      isLoading: false,
      
      addEntry: async (entryData) => {
        const { user } = useAuthStore.getState();
        if (!user) return { success: false, error: 'User not authenticated' };
        
        set({ isLoading: true });
        
        try {
          if (isApiMode()) {
            // API模式：调用后端API
            const response = await entriesApi.createEntry({
              date: entryData.date,
              emotion: entryData.emotion.id,
              content: entryData.content
            });
            
            if (response.success && response.data) {
              set((state) => ({
                entries: [response.data!, ...state.entries.filter(e => e.date !== response.data!.date || e.userId !== user.id)],
                isLoading: false
              }));
              return { success: true };
            } else {
              set({ isLoading: false });
              return { success: false, error: response.error || 'Failed to create entry' };
            }
          } else {
            // 本地模式：使用原有逻辑
            const newEntry: DiaryEntry = {
              ...entryData,
              id: `entry-${user.id}-${Date.now()}`,
              userId: user.id,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
            
            set((state) => ({
              entries: [newEntry, ...state.entries.filter(e => e.date !== newEntry.date || e.userId !== user.id)],
              isLoading: false
            }));
            
            return { success: true };
          }
        } catch (error) {
          console.error('Failed to add entry:', error);
          set({ isLoading: false });
          
          // 改进错误处理逻辑
          let errorMessage = 'Failed to create entry';
          
          if (error instanceof ApiError) {
            errorMessage = error.message || 'API请求失败';
          } else if (error instanceof Error) {
            errorMessage = error.message || '创建记录时发生错误';
          } else if (typeof error === 'string') {
            errorMessage = error;
          } else if (error && typeof error === 'object') {
            // 处理其他类型的错误对象
            errorMessage = (error as any).message || (error as any).error || '未知错误';
          }
          
          return { success: false, error: errorMessage };
        }
      },
      
      updateEntry: async (id, updates) => {
        const { user } = useAuthStore.getState();
        if (!user) return { success: false, error: 'User not authenticated' };
        
        set({ isLoading: true });
        
        try {
          if (isApiMode()) {
            // API模式：调用后端API
            const updateData: any = {};
            if (updates.emotion) {
              updateData.emotion = updates.emotion.id;
            }
            if (updates.content !== undefined) {
              updateData.content = updates.content;
            }
            
            const response = await entriesApi.updateEntry(id, updateData);
            
            if (response.success && response.data) {
              set((state) => ({
                entries: state.entries.map(entry => 
                  entry.id === id && entry.userId === user.id
                    ? response.data!
                    : entry
                ),
                isLoading: false
              }));
              return { success: true };
            } else {
              set({ isLoading: false });
              return { success: false, error: response.error || 'Failed to update entry' };
            }
          } else {
            // 本地模式：使用原有逻辑
            set((state) => ({
              entries: state.entries.map(entry => 
                entry.id === id && entry.userId === user.id
                  ? { ...entry, ...updates, updatedAt: new Date().toISOString() }
                  : entry
              ),
              isLoading: false
            }));
            
            return { success: true };
          }
        } catch (error) {
          console.error('Failed to update entry:', error);
          set({ isLoading: false });
          
          // 改进错误处理逻辑
          let errorMessage = 'Failed to update entry';
          
          if (error instanceof ApiError) {
            errorMessage = error.message || 'API请求失败';
          } else if (error instanceof Error) {
            errorMessage = error.message || '更新记录时发生错误';
          } else if (typeof error === 'string') {
            errorMessage = error;
          } else if (error && typeof error === 'object') {
            // 处理其他类型的错误对象
            errorMessage = (error as any).message || (error as any).error || '未知错误';
          }
          
          return { success: false, error: errorMessage };
        }
      },
      
      deleteEntry: async (id) => {
        const { user } = useAuthStore.getState();
        if (!user) return { success: false, error: 'User not authenticated' };
        
        set({ isLoading: true });
        
        try {
          if (isApiMode()) {
            // API模式：调用后端API
            const response = await entriesApi.deleteEntry(id);
            
            if (response.success) {
              set((state) => ({
                entries: state.entries.filter(entry => !(entry.id === id && entry.userId === user.id)),
                isLoading: false
              }));
              return { success: true };
            } else {
              set({ isLoading: false });
              return { success: false, error: response.error || 'Failed to delete entry' };
            }
          } else {
            // 本地模式：使用原有逻辑
            set((state) => ({
              entries: state.entries.filter(entry => !(entry.id === id && entry.userId === user.id)),
              isLoading: false
            }));
            
            return { success: true };
          }
        } catch (error) {
          console.error('Failed to delete entry:', error);
          set({ isLoading: false });
          
          // 改进错误处理逻辑
          let errorMessage = 'Failed to delete entry';
          
          if (error instanceof ApiError) {
            errorMessage = error.message || 'API请求失败';
          } else if (error instanceof Error) {
            errorMessage = error.message || '删除记录时发生错误';
          } else if (typeof error === 'string') {
            errorMessage = error;
          } else if (error && typeof error === 'object') {
            // 处理其他类型的错误对象
            errorMessage = (error as any).message || (error as any).error || '未知错误';
          }
          
          return { success: false, error: errorMessage };
        }
      },
      
      getEntryByDate: (date) => {
        const { user } = useAuthStore.getState();
        if (!user) return undefined;
        
        return get().entries.find(entry => entry.date === date && entry.userId === user.id);
      },
      
      setCurrentEntry: (entry) => {
        set({ currentEntry: entry });
      },
      
      generateMockData: async () => {
        const { user } = useAuthStore.getState();
        if (!user) return;
        
        const currentEntries = get().entries;
        const userEntries = currentEntries.filter(entry => entry.userId === user.id);
        
        // 如果用户已有数据，不生成模拟数据
        if (userEntries.length > 0) return;
        
        if (isApiMode()) {
          // API模式：不生成模拟数据，因为数据来自服务器
          return;
        } else {
          // 本地模式：生成模拟数据
          const mockEntries = generateMockEntries(user.id);
          set((state) => ({
            entries: [...state.entries, ...mockEntries]
          }));
        }
      },
      
      getUserEntries: () => {
        const { user } = useAuthStore.getState();
        if (!user) return [];
        
        return get().entries.filter(entry => entry.userId === user.id);
      },
      
      clearUserData: () => {
        const { user } = useAuthStore.getState();
        if (!user) return;
        
        set((state) => ({
          entries: state.entries.filter(entry => entry.userId !== user.id),
          currentEntry: null
        }));
      },
      
      loadUserEntries: async () => {
        const { user } = useAuthStore.getState();
        if (!user) return { success: false, error: 'User not authenticated' };
        
        if (!isApiMode()) {
          // 本地模式：数据已经在本地存储中，但需要确保emotion是对象格式
          set((state) => ({
            entries: state.entries.map(entry => {
              if (typeof (entry.emotion as any) === 'string') {
                const emotionObj = EMOTIONS.find(e => e.id === (entry.emotion as any));
                return {
                  ...entry,
                  emotion: emotionObj || EMOTIONS[0] // 如果找不到对应的emotion，使用默认的第一个
                };
              }
              return entry;
            })
          }));
          return { success: true };
        }
        
        set({ isLoading: true });
        
        try {
          // API模式：从服务器加载用户数据
          const response = await entriesApi.getEntries();
          
          if (response.success && response.data) {
            // 转换API返回的数据，将emotion字符串转换为Emotion对象
            const convertedEntries = response.data.entries.map((entry: any) => {
              const emotionObj = EMOTIONS.find(e => e.id === entry.emotion);
              return {
                ...entry,
                emotion: emotionObj || EMOTIONS[0] // 如果找不到对应的emotion，使用默认的第一个
              };
            });
            
            set((state) => ({
              entries: [
                ...state.entries.filter(entry => entry.userId !== user.id),
                ...convertedEntries
              ],
              isLoading: false
            }));
            return { success: true };
          } else {
            set({ isLoading: false });
            return { success: false, error: 'Failed to load entries' };
          }
        } catch (error) {
          console.error('Failed to load entries:', error);
          set({ isLoading: false });
          
          // 改进错误处理逻辑
          let errorMessage = 'Failed to load entries';
          
          if (error instanceof ApiError) {
            errorMessage = error.message || 'API请求失败';
          } else if (error instanceof Error) {
            errorMessage = error.message || '加载记录时发生错误';
          } else if (typeof error === 'string') {
            errorMessage = error;
          } else if (error && typeof error === 'object') {
            // 处理其他类型的错误对象
            errorMessage = (error as any).message || (error as any).error || '未知错误';
          }
          
          return { success: false, error: errorMessage };
        }
      }
    }),
    {
      name: 'diary-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ entries: state.entries })
    }
  )
);