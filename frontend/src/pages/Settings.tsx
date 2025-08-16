import React from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Globe, ArrowLeft, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getAppConfig } from '../config/api';
import { toast } from 'sonner';

export default function Settings() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const appConfig = getAppConfig();

  const languages = [
    { code: 'zh', name: t('settings.chinese'), flag: '🇨🇳' },
    { code: 'en', name: t('settings.english'), flag: '🇺🇸' },
    { code: 'ja', name: t('settings.japanese'), flag: '🇯🇵' }
  ];

  const handleLanguageChange = (languageCode: string) => {
    i18n.changeLanguage(languageCode);
    toast.success(t('common.success'));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate(-1)}
            className="p-2 bg-white/80 backdrop-blur-sm rounded-full shadow-lg border border-purple-100 hover:bg-white/90 transition-all duration-300"
          >
            <ArrowLeft className="w-5 h-5 text-purple-600" />
          </motion.button>
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
              <SettingsIcon className="w-8 h-8 text-purple-600" />
              {t('settings.title')}
            </h1>
          </div>
        </div>

        <div className="space-y-6">
          {/* Language Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-purple-100"
          >
            <div className="flex items-center gap-3 mb-4">
              <Globe className="w-6 h-6 text-purple-600" />
              <h2 className="text-xl font-semibold text-gray-800">{t('settings.language')}</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {languages.map((language) => (
                <motion.button
                  key={language.code}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleLanguageChange(language.code)}
                  className={`p-4 rounded-xl border-2 transition-all duration-300 flex items-center gap-3 ${
                    i18n.language === language.code
                      ? 'border-purple-500 bg-purple-50 text-purple-700'
                      : 'border-gray-200 bg-white hover:border-purple-300 hover:bg-purple-50'
                  }`}
                >
                  <span className="text-2xl">{language.flag}</span>
                  <span className="font-medium">{language.name}</span>
                </motion.button>
              ))}
            </div>
          </motion.div>

          {/* Current Configuration Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-purple-100"
          >
            <div className="flex items-center gap-3 mb-4">
              <Info className="w-6 h-6 text-purple-600" />
              <h2 className="text-xl font-semibold text-gray-800">当前配置</h2>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-purple-50 rounded-xl border border-purple-200">
                  <div className="text-sm font-medium text-purple-700 mb-1">存储模式</div>
                  <div className="text-lg font-semibold text-purple-800">
                    {appConfig?.storage.mode === 'local' ? '本地存储' : 'API 模式'}
                  </div>
                  <div className="text-sm text-purple-600 mt-1">
                    {appConfig?.storage.mode === 'local' 
                      ? '数据保存在浏览器本地' 
                      : '数据保存在服务器'
                    }
                  </div>
                </div>
                
                {appConfig?.storage.mode === 'api' && (
                  <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                    <div className="text-sm font-medium text-blue-700 mb-1">API 服务器</div>
                    <div className="text-lg font-semibold text-blue-800 break-all">
                      {appConfig?.api.baseUrl}
                    </div>
                    <div className="text-sm text-blue-600 mt-1">
                      超时: {appConfig?.api.timeout}ms
                    </div>
                  </div>
                )}
              </div>
              
              <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                <div className="text-sm font-medium text-gray-700 mb-2">应用信息</div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">名称:</span>
                    <span className="ml-2 font-medium">{appConfig?.app.name}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">版本:</span>
                    <span className="ml-2 font-medium">{appConfig?.app.version}</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-blue-50 border border-blue-200 rounded-2xl p-6"
          >
            <h3 className="font-semibold text-blue-800 mb-2">配置说明</h3>
            <div className="text-sm text-blue-700 space-y-2">
              <p><strong>配置文件：</strong>应用配置通过根目录的 <code className="bg-blue-100 px-1 rounded">config.json</code> 文件控制。</p>
              <p><strong>本地存储：</strong>数据保存在浏览器本地，无需网络连接，但数据仅在当前设备可用。</p>
              <p><strong>API 模式：</strong>数据保存在服务器，支持多设备同步，需要有效的API服务器。</p>
              <p className="text-blue-600">💡 要修改配置，请编辑 <code className="bg-blue-100 px-1 rounded">config.json</code> 文件并重新加载应用。</p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}