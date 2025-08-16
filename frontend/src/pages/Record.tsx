import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Save, Camera, Mic, X } from 'lucide-react';
import { format } from 'date-fns';
import { zhCN, enUS, ja } from 'date-fns/locale';
import { useDiaryStore } from '../store/diaryStore';
import { EMOTIONS, Emotion } from '../types';
import { useDropzone } from 'react-dropzone';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export default function Record() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addEntry, updateEntry, getEntryByDate, getUserEntries, isLoading } = useDiaryStore();
  const { t, i18n } = useTranslation();
  
  const editId = searchParams.get('edit');
  const today = format(new Date(), 'yyyy-MM-dd');
  
  // 将 existingEntry 改为 state，以便能够响应 entries 变化
  const [existingEntry, setExistingEntry] = useState(() => {
    return editId 
      ? getUserEntries().find(entry => entry.id === editId)
      : getEntryByDate(today);
  });
  
  const [selectedEmotion, setSelectedEmotion] = useState<Emotion | null>(null);
  const [content, setContent] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  
  // 监听 entries 变化，更新 existingEntry
  useEffect(() => {
    const newExistingEntry = editId 
      ? getUserEntries().find(entry => entry.id === editId)
      : getEntryByDate(today);
    setExistingEntry(newExistingEntry);
  }, [getUserEntries(), editId, today, getEntryByDate]);
  
  // 当 existingEntry 变化时，重置表单状态
  useEffect(() => {
    setSelectedEmotion(existingEntry?.emotion || null);
    setContent(existingEntry?.content || '');
    setPhotos(existingEntry?.photos || []);
  }, [existingEntry]);
  
  useEffect(() => {
    setWordCount(content.length);
  }, [content]);
  
  // 处理图片上传
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif']
    },
    maxFiles: 3,
    onDrop: (acceptedFiles) => {
      const newPhotos = acceptedFiles.map(file => URL.createObjectURL(file));
      setPhotos(prev => [...prev, ...newPhotos].slice(0, 3));
    }
  });
  
  // 删除照片
  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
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
      case 'en': return 'MMMM dd, yyyy';
      case 'ja': return 'yyyy年MM月dd日';
      default: return 'yyyy年MM月dd日';
    }
  };

  // 保存记录
  const handleSave = async () => {
    if (!selectedEmotion || !content.trim()) {
      toast.error(t('record.selectMood') + ' ' + t('record.writeDiary'));
      return;
    }
    
    setIsSaving(true);
    
    try {
      let result;
      
      if (existingEntry) {
        // 更新现有记录
        result = await updateEntry(existingEntry.id, {
          emotion: selectedEmotion,
          content: content.trim(),
          photos: photos.length > 0 ? photos : undefined
        });
      } else {
        // 创建新记录
        result = await addEntry({
          date: editId ? existingEntry?.date || today : today,
          emotion: selectedEmotion,
          content: content.trim(),
          photos: photos.length > 0 ? photos : undefined
        });
      }
      
      if (result.success) {
        toast.success(existingEntry ? t('record.updateSuccess') : t('record.saveSuccess'));
        // 延迟导航，让toast有时间显示
        setTimeout(() => {
          // 如果是从编辑模式进入，返回到历史页面；否则返回首页
          navigate(editId ? '/history' : '/');
        }, 1000);
      } else {
        // 确保错误信息是字符串格式
        let errorMessage = existingEntry ? t('record.updateError') : t('record.saveError');
        if (result.error) {
          if (typeof result.error === 'string') {
            errorMessage = result.error;
          } else if (result.error && typeof result.error === 'object') {
            // 处理ApiError或其他错误对象
            errorMessage = (result.error as any).message || (result.error as any).toString() || errorMessage;
          }
        }
        toast.error(errorMessage);
      }
    } catch (error) {
      console.error('Save failed:', error);
      
      // 改进catch块的错误处理
      let errorMessage = existingEntry ? t('record.updateError') : t('record.saveError');
      
      if (error instanceof Error) {
        errorMessage = error.message || errorMessage;
      } else if (typeof error === 'string') {
        errorMessage = error;
      } else if (error && typeof error === 'object') {
        errorMessage = (error as any).message || (error as any).toString() || errorMessage;
      }
      
      toast.error(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };
  
  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(editId ? '/history' : '/')}
          className="p-2 rounded-full bg-white/50 backdrop-blur-sm shadow-soft"
        >
          <ArrowLeft size={20} className="text-gray-600" />
        </button>
        
        <h1 className="text-xl font-bold text-gray-800">
          {existingEntry ? t('common.edit') : t('record.title')}
        </h1>
        
        <button
          data-testid="header-save-button"
          onClick={handleSave}
          disabled={!selectedEmotion || !content.trim() || isSaving || isLoading}
          className="p-2 rounded-full bg-gradient-to-r from-purple-400 to-blue-400 text-white shadow-soft disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSaving || isLoading ? (
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
          ) : (
            <Save size={20} />
          )}
        </button>
      </div>
      
      {/* 日期显示 */}
      <div className="text-center">
        <p className="text-gray-600">
          {existingEntry && editId 
            ? format(new Date(existingEntry.date), getDateFormat(), { locale: getDateLocale() })
            : format(new Date(), getDateFormat(), { locale: getDateLocale() })
          }
        </p>
      </div>
      
      {/* 情绪选择器 */}
      <motion.div 
        className="bg-white/60 backdrop-blur-sm rounded-3xl p-6 shadow-soft"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="text-lg font-semibold text-gray-800 mb-4 text-center">
          {t('record.selectMood')}
        </h2>
        
        <div className="grid grid-cols-4 gap-3" data-testid="emotion-selector">
          {EMOTIONS.map((emotion) => (
            <motion.button
              key={emotion.id}
              data-emotion-id={emotion.id}
              onClick={() => setSelectedEmotion(emotion)}
              className={`p-4 rounded-2xl text-center transition-all duration-300 ${
                selectedEmotion?.id === emotion.id
                  ? 'bg-gradient-to-br from-purple-100 to-blue-100 scale-105 shadow-glow selected'
                  : 'bg-white/50 hover:bg-white/70'
              }`}
              whileTap={{ scale: 0.95 }}
              whileHover={{ scale: 1.05 }}
            >
              <div className="text-2xl mb-1">{emotion.emoji}</div>
              <div className="text-xs font-medium text-gray-700">
                {t(`moods.${emotion.id}`)}
              </div>
            </motion.button>
          ))}
        </div>
        
        {/* 情绪强度调节 */}
        {selectedEmotion && (
          <motion.div 
            className="mt-6 space-y-3"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            transition={{ duration: 0.3 }}
          >
            <p className="text-sm text-gray-600 text-center" data-testid="intensity-value">
              {t('record.intensity')}: {selectedEmotion.intensity || 3}
            </p>
            <input
              type="range"
              min="1"
              max="5"
              value={selectedEmotion.intensity || 3}
              onChange={(e) => setSelectedEmotion({
                ...selectedEmotion,
                intensity: parseInt(e.target.value)
              })}
              className="w-full h-2 bg-gradient-to-r from-purple-200 to-blue-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>{t('record.mild')}</span>
              <span>{t('record.intense')}</span>
            </div>
          </motion.div>
        )}
      </motion.div>
      
      {/* 日记编辑器 */}
      <motion.div 
        className="bg-white/60 backdrop-blur-sm rounded-3xl p-6 shadow-soft"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">
            {t('record.writeDiary')}
          </h2>
          <span className="text-sm text-gray-500" data-testid="character-count">
            {wordCount}/500
          </span>
        </div>
        
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={t('record.placeholder')}
          maxLength={500}
          className="w-full h-32 p-4 bg-white/50 border border-gray-200 rounded-2xl resize-none focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-transparent transition-all duration-300"
        />
      </motion.div>
      
      {/* 媒体上传 */}
      <motion.div 
        className="bg-white/60 backdrop-blur-sm rounded-3xl p-6 shadow-soft"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          {t('record.uploadPhoto')} / {t('record.recordAudio')}
        </h2>
        
        {/* 照片上传区域 */}
        <div
          {...getRootProps()}
          data-testid="photo-upload-area"
          className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-300 ${
            isDragActive 
              ? 'border-purple-400 bg-purple-50' 
              : 'border-gray-300 hover:border-purple-300 hover:bg-purple-25'
          }`}
        >
          <input {...getInputProps()} />
          <Camera size={32} className="mx-auto mb-2 text-gray-400" data-testid="camera-icon" />
          <p className="text-sm text-gray-600">
            {isDragActive ? t('record.dropPhoto') : t('record.dragPhoto')}
          </p>
          <p className="text-xs text-gray-500 mt-1" data-testid="photo-limit-text">
            {t('record.photoLimit')}
          </p>
        </div>
        
        {/* 照片预览 */}
        {photos.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {photos.map((photo, index) => (
              <div key={index} className="relative group">
                <img
                  src={photo}
                  alt={`照片 ${index + 1}`}
                  className="w-full h-20 object-cover rounded-lg"
                />
                <button
                  onClick={() => removePhoto(index)}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
        
        {/* 录音功能 */}
        <div className="mt-4 pt-4 border-t border-gray-200">
          <button
            onClick={() => setIsRecording(!isRecording)}
            data-testid={isRecording ? "stop-record-button" : "record-button"}
            className={`flex items-center justify-center space-x-2 w-full py-3 rounded-2xl transition-all duration-300 ${
              isRecording 
                ? 'bg-red-100 text-red-600' 
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <Mic size={20} />
            <span>
              {isRecording ? t('record.audioStop') : t('record.recordAudio')}
            </span>
          </button>
          
          {isRecording && (
            <motion.div 
              className="mt-2 text-center"
              data-testid="recording-status"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="flex items-center justify-center space-x-1">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                <span className="text-sm text-red-600">{t('record.audioRecording')}</span>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
      
      {/* 保存按钮 */}
      <motion.button
        type="submit"
        onClick={handleSave}
        disabled={!selectedEmotion || !content.trim() || isSaving || isLoading}
        className="w-full py-4 bg-gradient-to-r from-purple-400 to-blue-400 text-white font-semibold rounded-2xl shadow-jelly disabled:opacity-50 disabled:cursor-not-allowed jelly-button flex items-center justify-center space-x-2"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        whileTap={{ scale: 0.98 }}
      >
        {isSaving || isLoading ? (
          <>
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            <span data-testid="saving-status">{existingEntry ? t('record.updating') : t('record.saving')}</span>
          </>
        ) : (
          <span>{existingEntry ? t('common.edit') : t('record.save')}</span>
        )}
      </motion.button>
    </div>
  );
}