const express = require('express');
const DiaryEntry = require('../models/DiaryEntry');
const { authenticateToken } = require('../middleware/auth');
const {
  validateCreateEntry,
  validateUpdateEntry,
  validateDeleteEntry,
  validateGetEntries
} = require('../middleware/validation');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { createSpan, addSpanEvent, setSpanAttributes, traceEntryOperation, traceStatsOperation } = require('../middleware/tracing');

const router = express.Router();

// 所有路由都需要认证
router.use(authenticateToken);

// 获取用户的心情记录
router.get('/', createSpan('entries.list'), validateGetEntries, asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    startDate,
    endDate,
    emotion
  } = req.query;

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    startDate,
    endDate,
    emotion
  };

  const result = await DiaryEntry.findByUserId(req.user.id, options);

  res.json({
    success: true,
    data: {
      entries: result.entries.map(entry => entry.toJSON()),
      pagination: result.pagination
    }
  });
}));

// 创建新的心情记录
router.post('/', createSpan('entries.create'), validateCreateEntry, asyncHandler(async (req, res) => {
  const { emotion, content, date, tags = [] } = req.body;

  // 开始追踪日记创建操作
  const entryTrace = traceEntryOperation('create', {
    userId: req.user.id,
    emotion: emotion,
    date: date
  });

  try {
    // 添加详细属性
    entryTrace.setAttributes({
      'entry.create.emotion': emotion,
      'entry.create.content_length': content?.length || 0,
      'entry.create.date': date,
      'entry.create.tags_count': tags?.length || 0,
      'entry.create.user_id': req.user.id
    });

    if (req.span) {
      req.span.setAttributes({
        'entry.emotion': emotion,
        'entry.content_length': content?.length || 0,
        'entry.date': date,
        'entry.tags': tags?.join(',') || ''
      });
      
      req.span.addEvent('entry.creation_start', {
        'user.id': req.user.id,
        'entry.emotion': emotion,
        'entry.date': date
      });
    }

    // 检查同一天是否已有记录
    const existingEntries = await DiaryEntry.findByUserId(req.user.id, {
      startDate: date,
      endDate: date,
      limit: 1
    });

    if (existingEntries.entries.length > 0) {
      entryTrace.setAttributes({
        'entry.create.duplicate_found': true,
        'entry.create.existing_entry_id': existingEntries.entries[0].id
      });
      
      if (req.span) {
        req.span.addEvent('entry.duplicate_check_failed', {
          'existing_entry.id': existingEntries.entries[0].id,
          'existing_entry.date': date
        });
      }
      
      entryTrace.end(false, new Error('ENTRY_EXISTS'));
      
      throw new AppError(
        '该日期已有心情记录',
        409,
        'ENTRY_EXISTS',
        '每天只能创建一条心情记录，您可以选择更新现有记录'
      );
    }

    entryTrace.setAttributes({
      'entry.create.duplicate_check_passed': true
    });

    const entry = await DiaryEntry.create({
      user_id: req.user.id,
      emotion,
      content,
      date,
      tags
    });

    // 记录成功创建
    entryTrace.setAttributes({
      'entry.create.entry_id': entry.id,
      'entry.create.created_at': entry.created_at
    });
    
    if (req.span) {
      req.span.addEvent('entry.created', {
        'entry.id': entry.id,
        'entry.created_at': entry.created_at
      });
    }
    
    entryTrace.end(true);

    res.status(201).json({
      success: true,
      message: '记录创建成功',
      data: entry.toJSON()
    });
  } catch (error) {
    entryTrace.setAttributes({
      'entry.create.error_type': error.name,
      'entry.create.error_message': error.message
    });
    entryTrace.end(false, error);
    throw error;
  }
}));

// 搜索心情记录 - 必须在 /:id 路由之前
router.get('/search', createSpan('entries.search'), asyncHandler(async (req, res) => {
  const { q, page = 1, limit = 20 } = req.query;

  if (!q || q.trim().length === 0) {
    throw new AppError('搜索关键词不能为空', 400, 'EMPTY_QUERY');
  }

  const { database } = require('../database/database');
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const searchTerm = `%${q.trim()}%`;

  // 搜索内容和标签
  const entries = await database.query(
    `SELECT * FROM diary_entries 
     WHERE user_id = ? AND (content LIKE ? OR tags LIKE ?)
     ORDER BY date DESC 
     LIMIT ? OFFSET ?`,
    [req.user.id, searchTerm, searchTerm, parseInt(limit), offset]
  );

  const totalResult = await database.get(
    `SELECT COUNT(*) as count FROM diary_entries 
     WHERE user_id = ? AND (content LIKE ? OR tags LIKE ?)`,
    [req.user.id, searchTerm, searchTerm]
  );

  const total = totalResult.count;

  res.json({
    success: true,
    data: {
      entries: entries.map(entry => new DiaryEntry(entry).toJSON()),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit)),
        hasNext: parseInt(page) * parseInt(limit) < total,
        hasPrev: parseInt(page) > 1
      },
      query: q
    }
  });
}));

// 获取单个心情记录
router.get('/:id', createSpan('entries.get'), validateDeleteEntry, asyncHandler(async (req, res) => {
  const { id } = req.params;

  const entry = await DiaryEntry.findByIdAndUserId(id, req.user.id);
  if (!entry) {
    throw new AppError('记录不存在', 404, 'ENTRY_NOT_FOUND');
  }

  res.json({
    success: true,
    data: entry.toJSON()
  });
}));

// 更新心情记录
router.put('/:id', createSpan('entries.update'), validateUpdateEntry, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { emotion, content, tags } = req.body;

  // 开始追踪日记更新操作
  const entryTrace = traceEntryOperation('update', {
    userId: req.user.id,
    entryId: id
  });

  try {
    // 添加详细属性
    entryTrace.setAttributes({
      'entry.update.entry_id': id,
      'entry.update.user_id': req.user.id,
      'entry.update.new_emotion': emotion,
      'entry.update.new_content_length': content?.length || 0,
      'entry.update.new_tags_count': tags?.length || 0
    });

    if (req.span) {
      req.span.setAttributes({
        'entry.id': id,
        'entry.new_emotion': emotion,
        'entry.new_content_length': content?.length || 0,
        'entry.new_tags': tags?.join(',') || ''
      });
      
      req.span.addEvent('entry.update_start', {
        'entry.id': id,
        'user.id': req.user.id
      });
    }

    const entry = await DiaryEntry.findByIdAndUserId(id, req.user.id);
    if (!entry) {
      entryTrace.setAttributes({
        'entry.update.entry_found': false,
        'entry.update.failure_reason': 'entry_not_found'
      });
      
      if (req.span) {
        req.span.addEvent('entry.not_found', {
          'entry.id': id
        });
      }
      
      entryTrace.end(false, new Error('ENTRY_NOT_FOUND'));
      throw new AppError('记录不存在', 404, 'ENTRY_NOT_FOUND');
    }

    // 记录原始值用于比较
    entryTrace.setAttributes({
      'entry.update.entry_found': true,
      'entry.update.original_emotion': entry.emotion,
      'entry.update.original_content_length': entry.content?.length || 0,
      'entry.update.original_tags_count': entry.tags?.length || 0
    });

    const updatedEntry = await entry.update({ emotion, content, tags });

    // 记录成功更新
    entryTrace.setAttributes({
      'entry.update.updated_at': updatedEntry.updated_at,
      'entry.update.changes_made': true
    });
    
    if (req.span) {
      req.span.addEvent('entry.updated', {
        'entry.id': id,
        'entry.updated_at': updatedEntry.updated_at
      });
    }
    
    entryTrace.end(true);

    res.json({
      success: true,
      message: '记录更新成功',
      data: updatedEntry.toJSON()
    });
  } catch (error) {
    entryTrace.setAttributes({
      'entry.update.error_type': error.name,
      'entry.update.error_message': error.message
    });
    entryTrace.end(false, error);
    throw error;
  }
}));

// 删除心情记录
router.delete('/:id', createSpan('entries.delete'), validateDeleteEntry, asyncHandler(async (req, res) => {
  const { id } = req.params;

  const entry = await DiaryEntry.findByIdAndUserId(id, req.user.id);
  if (!entry) {
    throw new AppError('记录不存在', 404, 'ENTRY_NOT_FOUND');
  }

  await entry.delete();

  res.json({
    success: true,
    message: '记录删除成功'
  });
}));

// 获取情绪统计
router.get('/stats/emotions', createSpan('entries.stats.emotions'), asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  // 开始追踪统计查询操作
  const statsTrace = traceStatsOperation('emotions', {
    userId: req.user.id,
    startDate,
    endDate
  });

  try {
    // 添加详细属性
    statsTrace.setAttributes({
      'stats.emotions.user_id': req.user.id,
      'stats.emotions.start_date': startDate || 'all',
      'stats.emotions.end_date': endDate || 'all',
      'stats.emotions.date_range_specified': !!(startDate && endDate)
    });

    if (req.span) {
      req.span.setAttributes({
        'stats.type': 'emotions',
        'stats.start_date': startDate || 'all',
        'stats.end_date': endDate || 'all',
        'stats.user_id': req.user.id
      });

      req.span.addEvent('stats.query_start', {
        'user.id': req.user.id,
        'query.type': 'emotions'
      });
    }

    const stats = await DiaryEntry.getEmotionStats(req.user.id, startDate, endDate);

    // 记录统计结果
    statsTrace.setAttributes({
      'stats.emotions.total_entries': stats.length || 0,
      'stats.emotions.unique_emotions': new Set(stats.map(s => s.emotion)).size,
      'stats.emotions.most_common': stats[0]?.emotion || 'none'
    });

    if (req.span) {
      req.span.addEvent('stats.query_completed', {
        'stats.total_entries': stats.length || 0,
        'stats.unique_emotions': new Set(stats.map(s => s.emotion)).size
      });
    }

    statsTrace.end(true);

    res.json({
      success: true,
      data: {
        emotions: stats
      }
    });
  } catch (error) {
    statsTrace.setAttributes({
      'stats.emotions.error_type': error.name,
      'stats.emotions.error_message': error.message
    });
    statsTrace.end(false, error);
    throw error;
  }
}));

// 获取标签统计
router.get('/stats/tags', createSpan('entries.stats.tags'), asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const stats = await DiaryEntry.getTagStats(req.user.id, startDate, endDate);

  res.json({
    success: true,
    data: {
      tags: stats
    }
  });
}));

// 获取心情趋势（按日期分组）
router.get('/stats/trends', createSpan('entries.stats.trends'), asyncHandler(async (req, res) => {
  const { startDate, endDate, groupBy = 'day' } = req.query;

  // 验证groupBy参数
  const validGroupBy = ['day', 'week', 'month'];
  if (!validGroupBy.includes(groupBy)) {
    throw new AppError('无效的分组参数', 400, 'INVALID_GROUP_BY');
  }

  let dateFormat;
  switch (groupBy) {
    case 'day':
      dateFormat = '%Y-%m-%d';
      break;
    case 'week':
      dateFormat = '%Y-%W';
      break;
    case 'month':
      dateFormat = '%Y-%m';
      break;
  }

  const { database } = require('../database/database');
  
  let whereClause = 'WHERE user_id = ?';
  let params = [req.user.id];

  if (startDate) {
    whereClause += ' AND date >= ?';
    params.push(startDate);
  }
  if (endDate) {
    whereClause += ' AND date <= ?';
    params.push(endDate);
  }

  const trends = await database.query(
    `SELECT 
       strftime('${dateFormat}', date) as period,
       emotion,
       COUNT(*) as count
     FROM diary_entries 
     ${whereClause}
     GROUP BY period, emotion
     ORDER BY period ASC`,
    params
  );

  // 重新组织数据结构
  const trendData = {};
  trends.forEach(row => {
    if (!trendData[row.period]) {
      trendData[row.period] = {};
    }
    trendData[row.period][row.emotion] = row.count;
  });

  res.json({
    success: true,
    data: {
      trends: trendData,
      groupBy
    }
  });
}));



module.exports = router;