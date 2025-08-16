import React from 'react';
import { WordCloudData } from '../types';

interface WordCloudProps {
  data: WordCloudData[];
  width?: number;
  height?: number;
}

const WordCloud: React.FC<WordCloudProps> = ({ data, width = 400, height = 300 }) => {
  if (!data || data.length === 0) {
    return (
      <div 
        className="flex items-center justify-center bg-gradient-to-br from-main-50 to-auxiliary-50 rounded-2xl border border-main-100"
        style={{ width, height }}
      >
        <p className="text-main-400 text-sm">暂无词汇数据</p>
      </div>
    );
  }

  // 计算字体大小
  const maxValue = Math.max(...data.map(item => item.value));
  const minValue = Math.min(...data.map(item => item.value));
  const range = maxValue - minValue || 1;

  const getRandomPosition = () => ({
    x: Math.random() * 70 + 15, // 15% to 85%
    y: Math.random() * 70 + 15, // 15% to 85%
  });

  const getFontSize = (value: number) => {
    const normalized = (value - minValue) / range;
    return Math.max(12, Math.min(32, 12 + normalized * 20));
  };

  const getColor = (index: number) => {
    const colors = [
      '#8B5CF6', // 紫色
      '#06B6D4', // 青色
      '#10B981', // 绿色
      '#F59E0B', // 黄色
      '#EF4444', // 红色
      '#EC4899', // 粉色
    ];
    return colors[index % colors.length];
  };

  return (
    <div 
      className="relative bg-gradient-to-br from-main-50 to-auxiliary-50 rounded-2xl border border-main-100 overflow-hidden"
      style={{ width, height }}
    >
      {data.map((item, index) => {
        const position = getRandomPosition();
        const fontSize = getFontSize(item.value);
        const color = getColor(index);
        
        return (
          <div
            key={`${item.text}-${index}`}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 font-medium cursor-pointer transition-all duration-300 hover:scale-110"
            style={{
              left: `${position.x}%`,
              top: `${position.y}%`,
              fontSize: `${fontSize}px`,
              color,
              textShadow: '0 1px 2px rgba(0,0,0,0.1)'
            }}
            title={`${item.text}: ${item.value}次`}
          >
            {item.text}
          </div>
        );
      })}
    </div>
  );
};

export default WordCloud;