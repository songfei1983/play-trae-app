import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { format, subDays, parseISO } from 'date-fns';
import { zhCN, enUS, ja } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { useDiaryStore } from '../store/diaryStore';
import { EmotionStats, WordCloudData, EmotionTrendPoint } from '../types';
import WordCloud from '../components/WordCloud';

type TimeRange = '7d' | '30d' | '90d';

export default function Analytics() {
  const { t, i18n } = useTranslation();
  const { getUserEntries } = useDiaryStore();
  const [timeRange, setTimeRange] = useState<TimeRange>('30d');
  
  const entries = getUserEntries();
  
  // 获取当前语言的日期格式化locale
  const getDateLocale = () => {
    switch (i18n.language) {
      case 'en': return enUS;
      case 'ja': return ja;
      default: return zhCN;
    }
  };
  
  // 获取时间范围内的数据
  const filteredEntries = useMemo(() => {
    const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;
    const cutoffDate = subDays(new Date(), days);
    return entries.filter(entry => 
      parseISO(entry.date) >= cutoffDate
    );
  }, [entries, timeRange]);
  
  // 情绪趋势数据
  const trendData = useMemo((): EmotionTrendPoint[] => {
    return filteredEntries.map(entry => ({
      date: format(parseISO(entry.date), 'MM/dd'),
      emotion: entry.emotion.name,
      intensity: entry.emotion.intensity || 3,
      emotionId: entry.emotion.id
    })).reverse();
  }, [filteredEntries]);
  
  // 情绪统计数据
  const emotionStats = useMemo((): EmotionStats[] => {
    const emotionCounts = filteredEntries.reduce((acc, entry) => {
      const emotionName = entry.emotion.name;
      acc[emotionName] = (acc[emotionName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const total = Object.values(emotionCounts).reduce((sum, count) => sum + count, 0);
    
    return Object.entries(emotionCounts).map(([emotionName, count]) => {
      const emotion = filteredEntries.find(e => e.emotion.name === emotionName)?.emotion;
      return {
        emotion: emotion!,
        count,
        percentage: Math.round((count / total) * 100)
      };
    }).sort((a, b) => b.count - a.count);
  }, [filteredEntries]);
  
  // 词云数据
  const wordCloudData = useMemo((): WordCloudData[] => {
    const allText = filteredEntries.map(entry => entry.content).join(' ');
    const words = allText.match(/[\u4e00-\u9fa5]{2,}/g) || [];
    
    const wordCounts: Record<string, number> = {};
     words.forEach(word => {
       wordCounts[word] = (wordCounts[word] || 0) + 1;
     });
    
    return Object.entries(wordCounts)
      .filter(([_, count]) => count > 1)
      .map(([word, count]) => ({
        text: word,
        value: count as number,
        color: `hsl(${Math.random() * 360}, 70%, 60%)`
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 20);
  }, [filteredEntries]);
  
  // 饼图颜色
  const pieColors = ['#E6E0F8', '#E3F2FD', '#FFE4E1', '#E0F8E6', '#FFE4B5', '#FFB6C1', '#F0F0F0', '#F8E6E0'];
  
  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">{t('analytics.title')}</h1>
        
        {/* 时间范围选择 */}
        <div className="flex bg-white/60 backdrop-blur-sm rounded-2xl p-1 shadow-soft" data-testid="time-range-selector">
          {[
            { key: '7d', label: t('analytics.7days') },
            { key: '30d', label: t('analytics.30days') },
            { key: '90d', label: t('analytics.90days') }
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTimeRange(key as TimeRange)}
              className={`px-3 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
                timeRange === key
                  ? 'bg-white shadow-sm text-purple-600'
                  : 'text-gray-600 hover:text-purple-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      
      {filteredEntries.length === 0 ? (
        <div className="text-center py-12 bg-white/60 backdrop-blur-sm rounded-2xl shadow-soft">
          <div className="text-4xl mb-4">📊</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">
            暂无数据
          </h3>
          <p className="text-gray-600">
            {t('analytics.noDataDesc')}
          </p>
        </div>
      ) : (
        <>
          {/* 情绪折线图 */}
          <motion.div
            className="bg-white/60 backdrop-blur-sm rounded-3xl p-6 shadow-soft"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              {t('analytics.emotionTrend')}
            </h2>
            
            <div className="h-64" data-testid="trend-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis 
                    dataKey="date" 
                    stroke="#6B7280"
                    fontSize={12}
                  />
                  <YAxis 
                    domain={[1, 5]}
                    stroke="#6B7280"
                    fontSize={12}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.95)',
                      border: 'none',
                      borderRadius: '12px',
                      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)'
                    }}
                    formatter={(value, name) => [value, t('analytics.intensity')]}
                    labelFormatter={(label) => `${t('analytics.date')}: ${label}`}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="intensity" 
                    stroke="url(#gradient)" 
                    strokeWidth={3}
                    dot={{ fill: '#8B5CF6', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, fill: '#8B5CF6' }}
                  />
                  <defs>
                    <linearGradient id="gradient" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#8B5CF6" />
                      <stop offset="100%" stopColor="#3B82F6" />
                    </linearGradient>
                  </defs>
                </LineChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
          
          {/* 词云组件 */}
          <motion.div
            className="bg-white/60 backdrop-blur-sm rounded-3xl p-6 shadow-soft"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              {t('analytics.wordCloud')}
            </h2>
            
            {wordCloudData.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>{t('analytics.noWordData')}</p>
              </div>
            ) : (
              <div data-testid="word-cloud">
                <WordCloud data={wordCloudData} />
              </div>
            )}
          </motion.div>
          
          {/* 情绪占比饼图 */}
          <motion.div
            className="bg-white/60 backdrop-blur-sm rounded-3xl p-6 shadow-soft"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              {t('analytics.emotionDistribution')}
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* 饼图 */}
              <div className="h-64" data-testid="emotion-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={emotionStats}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="count"
                    >
                      {emotionStats.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={pieColors[index % pieColors.length]} 
                        />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                        border: 'none',
                        borderRadius: '12px',
                        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)'
                      }}
                      formatter={(value, name) => [`${value} ${t('analytics.times')}`, t('analytics.frequency')]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              
              {/* 统计列表 */}
              <div className="space-y-3">
                {emotionStats.map((stat, index) => (
                  <motion.div
                    key={stat.emotion.id}
                    className="flex items-center justify-between p-3 bg-white/50 rounded-xl"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                  >
                    <div className="flex items-center space-x-3">
                      <div 
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: pieColors[index % pieColors.length] }}
                      />
                      <span className="text-lg">{stat.emotion.emoji}</span>
                      <span className="font-medium text-gray-800">
                        {t(`moods.${stat.emotion.id}`)}
                      </span>
                    </div>
                    
                    <div className="text-right">
                      <div className="font-semibold text-gray-800">
                        {stat.count} {t('analytics.times')}
                      </div>
                      <div className="text-sm text-gray-500">
                        {stat.percentage}%
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
          
          {/* 数据总览 */}
          <motion.div
            className="grid grid-cols-2 gap-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <div className="bg-gradient-to-br from-purple-100 to-blue-100 rounded-2xl p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">
                {filteredEntries.length}
              </div>
              <div className="text-sm text-gray-600">
                {t('analytics.totalRecords')}
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-pink-100 to-orange-100 rounded-2xl p-4 text-center">
              <div className="text-2xl font-bold text-pink-600">
                {emotionStats.length}
              </div>
              <div className="text-sm text-gray-600">
                {t('analytics.emotionTypes')}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}