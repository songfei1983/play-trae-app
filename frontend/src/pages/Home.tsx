import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Sun, Moon, Cloud, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { zhCN, enUS, ja } from 'date-fns/locale';
import { useDiaryStore } from '../store/diaryStore';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export default function Home() {
  const navigate = useNavigate();
  const { getUserEntries, getEntryByDate, generateMockData, loadUserEntries, isLoading } = useDiaryStore();
  const { t, i18n } = useTranslation();
  const [isInitializing, setIsInitializing] = useState(true);
  
  const today = format(new Date(), 'yyyy-MM-dd');
  const todayEntry = getEntryByDate(today);
  const userEntries = getUserEntries();
  
  // 初始化数据加载
  useEffect(() => {
    const initializeData = async () => {
      try {
        // 首先尝试加载用户数据（API模式下从服务器加载）
        const loadResult = await loadUserEntries();
        
        if (!loadResult.success) {
          toast.error(loadResult.error || t('common.loadError'));
        }
        
        // 如果用户没有数据，生成模拟数据（仅本地模式）
        if (getUserEntries().length === 0) {
          await generateMockData();
        }
      } catch (error) {
        console.error('Failed to initialize data:', error);
        toast.error(t('common.loadError'));
      } finally {
        setIsInitializing(false);
      }
    };
    
    initializeData();
  }, [loadUserEntries, generateMockData, getUserEntries, t]);
  
  // 获取当前时间对应的问候语和图标
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 6) {
      return { text: t('home.greeting'), icon: Moon, color: 'text-indigo-600' };
    } else if (hour < 12) {
      return { text: t('home.greeting'), icon: Sun, color: 'text-yellow-500' };
    } else if (hour < 18) {
      return { text: t('home.greeting'), icon: Sun, color: 'text-orange-500' };
    } else {
      return { text: t('home.greeting'), icon: Cloud, color: 'text-purple-600' };
    }
  };

  // 获取日期格式化的locale
  const getDateLocale = () => {
    switch (i18n.language) {
      case 'en': return enUS;
      case 'ja': return ja;
      default: return zhCN;
    }
  };

  // 获取日期格式
  const getDateFormat = () => {
    switch (i18n.language) {
      case 'en': return 'EEEE, MMMM dd, yyyy';
      case 'ja': return 'yyyy年MM月dd日 EEEE';
      default: return 'yyyy年MM月dd日 EEEE';
    }
  };
  
  const greeting = getGreeting();
  const GreetingIcon = greeting.icon;
  
  // 显示加载状态
  if (isInitializing || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="text-gray-600">{t('common.loading')}</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="space-y-8">
      {/* 欢迎区域 */}
      <motion.div 
        className="text-center space-y-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="flex items-center justify-center space-x-3">
          <GreetingIcon className={`w-8 h-8 ${greeting.color}`} />
          <h1 className="text-2xl font-bold text-gray-800">
            {greeting.text}
          </h1>
        </div>
        
        <p className="text-lg text-gray-600">
          {format(new Date(), getDateFormat(), { locale: getDateLocale() })}
        </p>
      </motion.div>
      
      {/* 今日状态卡片 */}
      <motion.div
        className="bg-white/60 backdrop-blur-sm rounded-3xl p-6 shadow-soft"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        {todayEntry ? (
          <div className="text-center space-y-3">
            <div className="text-4xl mb-2">{todayEntry.emotion.emoji}</div>
            <h3 className="text-lg font-semibold text-gray-800">
              {t('home.todayRecord')}: {t(`moods.${todayEntry.emotion.id}`)}
            </h3>
            <p className="text-gray-600 text-sm line-clamp-2">
              {todayEntry.content}
            </p>
            <button
              onClick={() => navigate('/record')}
              className="text-purple-600 text-sm font-medium hover:text-purple-700 transition-colors"
            >
              {t('common.edit')}
            </button>
          </div>
        ) : (
          <div className="text-center space-y-3">
            <div className="text-4xl mb-2">✨</div>
            <h3 className="text-lg font-semibold text-gray-800">
              {t('home.noRecordToday')}
            </h3>
            <p className="text-gray-600 text-sm">
              {t('home.quickRecord')}
            </p>
          </div>
        )}
      </motion.div>
      
      {/* 快速记录按钮 */}
      <motion.div 
        className="flex justify-center"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
      >
        <motion.button
          onClick={() => navigate('/record')}
          className="jelly-button bg-gradient-to-r from-purple-400 to-blue-400 text-white w-20 h-20 rounded-full shadow-jelly flex items-center justify-center breathing"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <Plus size={32} className="text-white" />
        </motion.button>
      </motion.div>
      
      {/* 快速导航 */}
      <motion.div 
        className="grid grid-cols-2 gap-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.6 }}
      >
        <motion.button
          onClick={() => navigate('/history')}
          className="card-hover bg-white/50 backdrop-blur-sm rounded-2xl p-4 text-center shadow-soft"
          whileTap={{ scale: 0.95 }}
        >
          <div className="text-2xl mb-2">📖</div>
          <h4 className="font-semibold text-gray-800">{t('home.viewHistory')}</h4>
          <p className="text-xs text-gray-600 mt-1">
            {userEntries.length} {t('history.noRecords')}
          </p>
        </motion.button>
        
        <motion.button
          onClick={() => navigate('/analytics')}
          className="card-hover bg-white/50 backdrop-blur-sm rounded-2xl p-4 text-center shadow-soft"
          whileTap={{ scale: 0.95 }}
        >
          <div className="text-2xl mb-2">📊</div>
          <h4 className="font-semibold text-gray-800">{t('home.viewAnalytics')}</h4>
          <p className="text-xs text-gray-600 mt-1">
            {t('analytics.moodTrend')}
          </p>
        </motion.button>
      </motion.div>
      
      {/* 温馨提示 */}
      <motion.div
        className="bg-gradient-to-r from-soft-pink/30 to-mint-green/30 rounded-2xl p-4 text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.8 }}
      >
        <p className="text-sm text-gray-700">
          💝 {i18n.language === 'en' ? 'Every emotion deserves to be recorded and cherished' : i18n.language === 'ja' ? 'すべての感情は記録され、大切にされる価値があります' : '每一份情绪都值得被记录和珍惜'}
        </p>
      </motion.div>
    </div>
  );
}