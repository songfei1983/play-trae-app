import { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, BookOpen, Calendar, TrendingUp, User } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './LanguageSwitcher';
import { useAuthStore } from '../store/authStore';

interface LayoutProps {
  children: ReactNode;
}



export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuthStore();

  const navigationItems = [
    {
      path: '/',
      icon: Home,
      label: t('nav.home'),
      color: 'text-purple-600'
    },
    {
      path: '/record',
      icon: BookOpen,
      label: t('nav.record'),
      color: 'text-blue-600'
    },
    {
      path: '/history',
      icon: Calendar,
      label: t('nav.history'),
      color: 'text-green-600'
    },
    {
      path: '/analytics',
      icon: TrendingUp,
      label: t('nav.analytics'),
      color: 'text-pink-600'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-cream via-mist-purple/30 to-light-blue/30">
      {/* 顶部用户信息栏 */}
      <div className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-lg border-b border-mist-purple/20 z-40">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
          {/* 用户信息 */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/profile')}
              className="flex items-center space-x-3 hover:bg-mist-purple/10 rounded-2xl p-2 transition-colors"
            >
              <div className="w-8 h-8 bg-gradient-to-r from-purple-400 to-blue-500 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-gray-800">{user?.username}</p>
                <p className="text-xs text-gray-500">{t('auth.welcome')}</p>
              </div>
            </button>
          </div>
          
          {/* 语言切换器 */}
          <LanguageSwitcher />
        </div>
      </div>
      
      {/* 主内容区域 */}
      <main className="pb-20 px-4 pt-20">
        <div className="max-w-md mx-auto">
          {children}
        </div>
      </main>

      {/* 底部导航栏 */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-lg border-t border-mist-purple/20">
        <div className="max-w-md mx-auto px-4">
          <div className="flex justify-around items-center py-2">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <motion.button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={`flex flex-col items-center py-2 px-3 rounded-2xl transition-all duration-300 ${
                    isActive 
                      ? 'bg-mist-purple/20 scale-105' 
                      : 'hover:bg-mist-purple/10'
                  }`}
                  whileTap={{ scale: 0.95 }}
                >
                  <Icon 
                    size={24} 
                    className={`mb-1 transition-colors duration-300 ${
                      isActive ? item.color : 'text-gray-500'
                    }`}
                  />
                  <span 
                    className={`text-xs font-medium transition-colors duration-300 ${
                      isActive ? item.color : 'text-gray-500'
                    }`}
                  >
                    {item.label}
                  </span>
                  
                  {/* 活跃指示器 */}
                  {isActive && (
                    <motion.div
                      className="absolute -top-1 w-1 h-1 bg-gradient-to-r from-purple-400 to-blue-400 rounded-full"
                      layoutId="activeIndicator"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}