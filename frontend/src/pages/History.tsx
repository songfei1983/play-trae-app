import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, List, ChevronLeft, ChevronRight, Edit, Trash2, AlertTriangle } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns';
import { zhCN, enUS, ja } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { useDiaryStore } from '../store/diaryStore';
import { DiaryEntry } from '../types';
import { toast } from 'sonner';

type ViewMode = 'calendar' | 'list';

export default function History() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { getUserEntries, deleteEntry, isLoading } = useDiaryStore();
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedEntry, setSelectedEntry] = useState<DiaryEntry | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [entryToDelete, setEntryToDelete] = useState<string | null>(null);
  
  const entries = getUserEntries();
  
  // 获取当前语言的日期格式化locale
  const getDateLocale = () => {
    switch (i18n.language) {
      case 'en': return enUS;
      case 'ja': return ja;
      default: return zhCN;
    }
  };
  
  // 获取星期标题
  const getWeekDays = () => {
    switch (i18n.language) {
      case 'en': return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      case 'ja': return ['日', '月', '火', '水', '木', '金', '土'];
      default: return ['日', '一', '二', '三', '四', '五', '六'];
    }
  };
  
  // 获取当前月份的所有日期
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  // 获取指定日期的记录
  const getEntryForDate = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return entries.find(entry => entry.date === dateStr);
  };
  
  // 切换月份
  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => 
      direction === 'prev' ? subMonths(prev, 1) : addMonths(prev, 1)
    );
  };
  
  // 编辑记录
  const handleEdit = (entryId: string) => {
    navigate(`/record?edit=${entryId}`);
  };
  
  // 显示删除确认对话框
  const handleDeleteClick = (entryId: string) => {
    setEntryToDelete(entryId);
    setShowDeleteConfirm(true);
  };

  // 确认删除记录
  const confirmDelete = async () => {
    if (!entryToDelete) return;
    
    setIsDeleting(true);
    
    try {
      const result = await deleteEntry(entryToDelete);
      
      if (result.success) {
        toast.success(t('history.deleteSuccess'));
        setSelectedEntry(null);
        setShowDeleteConfirm(false);
        setEntryToDelete(null);
      } else {
        toast.error(result.error || t('history.deleteError'));
      }
    } catch (error) {
      console.error('Delete failed:', error);
      toast.error(t('history.deleteError'));
    } finally {
      setIsDeleting(false);
    }
  };

  // 取消删除
  const cancelDelete = () => {
    setShowDeleteConfirm(false);
    setEntryToDelete(null);
  };
  
  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">{t('history.title')}</h1>
        
        {/* 视图切换 */}
        <div className="flex bg-white/60 backdrop-blur-sm rounded-2xl p-1 shadow-soft">
          <button
            onClick={() => setViewMode('calendar')}
            className={`flex items-center space-x-1 px-3 py-2 rounded-xl transition-all duration-300 ${
              viewMode === 'calendar'
                ? 'bg-white shadow-sm text-purple-600'
                : 'text-gray-600 hover:text-purple-600'
            }`}
          >
            <Calendar size={16} />
            <span className="text-sm font-medium">{t('history.calendar')}</span>
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center space-x-1 px-3 py-2 rounded-xl transition-all duration-300 ${
              viewMode === 'list'
                ? 'bg-white shadow-sm text-purple-600'
                : 'text-gray-600 hover:text-purple-600'
            }`}
          >
            <List size={16} />
            <span className="text-sm font-medium">{t('history.list')}</span>
          </button>
        </div>
      </div>
      
      <AnimatePresence mode="wait">
        {viewMode === 'calendar' ? (
          <motion.div
            key="calendar"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            {/* 月份导航 */}
            <div className="flex items-center justify-between bg-white/60 backdrop-blur-sm rounded-2xl p-4 shadow-soft">
              <button
                onClick={() => navigateMonth('prev')}
                className="p-2 rounded-full hover:bg-white/50 transition-colors"
              >
                <ChevronLeft size={20} className="text-gray-600" />
              </button>
              
              <h2 className="text-lg font-semibold text-gray-800">
                {format(currentDate, i18n.language === 'en' ? 'MMMM yyyy' : i18n.language === 'ja' ? 'yyyy年MM月' : 'yyyy年MM月', { locale: getDateLocale() })}
              </h2>
              
              <button
                onClick={() => navigateMonth('next')}
                className="p-2 rounded-full hover:bg-white/50 transition-colors"
              >
                <ChevronRight size={20} className="text-gray-600" />
              </button>
            </div>
            
            {/* 日历网格 */}
            <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-4 shadow-soft">
              {/* 星期标题 */}
              <div className="grid grid-cols-7 gap-1 mb-2">
                {getWeekDays().map(day => (
                  <div key={day} className="text-center text-sm font-medium text-gray-500 py-2">
                    {day}
                  </div>
                ))}
              </div>
              
              {/* 日期网格 */}
              <div className="grid grid-cols-7 gap-1">
                {monthDays.map(day => {
                  const entry = getEntryForDate(day);
                  const isToday = isSameDay(day, new Date());
                  const isCurrentMonth = isSameMonth(day, currentDate);
                  
                  return (
                    <motion.button
                      key={day.toISOString()}
                      onClick={() => entry && setSelectedEntry(entry)}
                      className={`relative aspect-square rounded-lg p-1 text-sm transition-all duration-300 ${
                        !isCurrentMonth
                          ? 'text-gray-300'
                          : entry
                          ? 'bg-gradient-to-br from-purple-100 to-blue-100 text-gray-800 hover:scale-105 shadow-sm'
                          : isToday
                          ? 'bg-purple-200 text-purple-800 font-semibold'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                      whileTap={{ scale: 0.95 }}
                      disabled={!entry}
                    >
                      <span className="block">{format(day, 'd')}</span>
                      {entry && (
                        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 text-xs">
                          {entry.emotion.emoji}
                        </div>
                      )}
                      {isToday && !entry && (
                        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-purple-600 rounded-full" />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="list"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-3"
          >
            {entries.length === 0 ? (
              <div className="text-center py-12 bg-white/60 backdrop-blur-sm rounded-2xl shadow-soft">
                <div className="text-4xl mb-4">📝</div>
                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                  {t('history.noRecords')}
                </h3>
                <p className="text-gray-600">
                  {t('history.startRecording')}
                </p>
              </div>
            ) : (
              entries.map((entry, index) => (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className="bg-white/60 backdrop-blur-sm rounded-2xl p-4 shadow-soft card-hover cursor-pointer"
                  onClick={() => setSelectedEntry(entry)}
                >
                  <div className="flex items-start space-x-3">
                    <div className="text-2xl">{entry.emotion.emoji}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-semibold text-gray-800">
                          {t(`moods.${entry.emotion.id}`)}
                        </h3>
                        <span className="text-sm text-gray-500">
                          {format(new Date(entry.date), i18n.language === 'en' ? 'MMM dd' : i18n.language === 'ja' ? 'MM月dd日' : 'MM月dd日', { locale: getDateLocale() })}
                        </span>
                      </div>
                      <p className="text-gray-600 text-sm line-clamp-2">
                        {entry.content}
                      </p>
                      {entry.photos && entry.photos.length > 0 && (
                        <div className="flex space-x-1 mt-2">
                          {entry.photos.slice(0, 3).map((photo, photoIndex) => (
                            <div key={photoIndex} className="w-8 h-8 rounded bg-gray-200 flex items-center justify-center">
                              <span className="text-xs">📷</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* 记录详情弹窗 */}
      <AnimatePresence>
        {selectedEntry && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end justify-center p-4"
            onClick={() => setSelectedEntry(null)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="bg-white rounded-t-3xl w-full max-w-md max-h-[80vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 space-y-4">
                {/* 头部 */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="text-3xl">{selectedEntry.emotion.emoji}</span>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800">
                        {selectedEntry.emotion.name}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {format(new Date(selectedEntry.date), i18n.language === 'en' ? 'EEEE, MMMM dd, yyyy' : i18n.language === 'ja' ? 'yyyy年MM月dd日 EEEE' : 'yyyy年MM月dd日 EEEE', { locale: getDateLocale() })}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <button 
                      onClick={() => handleEdit(selectedEntry.id)}
                      className="p-2 rounded-full bg-blue-100 text-blue-600 hover:bg-blue-200 transition-colors"
                      title={t('common.edit')}
                    >
                      <Edit size={16} />
                    </button>
                    <button 
                      onClick={() => handleDeleteClick(selectedEntry.id)}
                      disabled={isDeleting || isLoading}
                      className="p-2 rounded-full bg-red-100 text-red-600 hover:bg-red-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      title={t('common.delete')}
                    >
                      {isDeleting ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  </div>
                </div>
                
                {/* 内容 */}
                <div className="bg-gray-50 rounded-2xl p-4">
                  <p className="text-gray-800 leading-relaxed">
                    {selectedEntry.content}
                  </p>
                </div>
                
                {/* 照片 */}
                {selectedEntry.photos && selectedEntry.photos.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-gray-800">{t('history.photos')}</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {selectedEntry.photos.map((photo, index) => (
                        <img
                          key={index}
                          src={photo}
                          alt={`${t('history.photo')} ${index + 1}`}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                      ))}
                    </div>
                  </div>
                )}
                
                {/* 时间信息 */}
                <div className="text-xs text-gray-500 pt-4 border-t border-gray-200">
                  {t('history.createdAt')}：{format(new Date(selectedEntry.createdAt), 'yyyy-MM-dd HH:mm')}
                  {selectedEntry.updatedAt !== selectedEntry.createdAt && (
                    <div>
                      {t('history.updatedAt')}：{format(new Date(selectedEntry.updatedAt), 'yyyy-MM-dd HH:mm')}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 删除确认对话框 */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={cancelDelete}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="bg-white rounded-2xl p-6 w-full max-w-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center space-x-3 mb-4">
                <div className="p-2 bg-red-100 rounded-full">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-800">
                  {t('history.confirmDelete')}
                </h3>
              </div>
              
              <p className="text-gray-600 mb-6">
                {t('history.deleteWarning')}
              </p>
              
              <div className="flex space-x-3">
                <button
                  onClick={cancelDelete}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors disabled:opacity-50"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={confirmDelete}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center"
                >
                  {isDeleting ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  ) : (
                    t('common.delete')
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}