const { v4: uuidv4 } = require('uuid');
const { database } = require('../database/database');

class DiaryEntry {
  constructor(data) {
    this.id = data.id;
    this.user_id = data.user_id;
    this.emotion = data.emotion;
    this.content = data.content;
    this.date = data.date;
    this.tags = data.tags ? JSON.parse(data.tags) : [];
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // 创建新的心情记录
  static async create({ user_id, emotion, content, date, tags = [] }) {
    try {
      const id = uuidv4();
      const now = new Date().toISOString();
      const tagsJson = JSON.stringify(tags);

      await database.run(
        `INSERT INTO diary_entries (id, user_id, emotion, content, date, tags, created_at, updated_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, user_id, emotion, content, date, tagsJson, now, now]
      );

      return DiaryEntry.findById(id);
    } catch (error) {
      throw error;
    }
  }

  // 根据ID查找记录
  static async findById(id) {
    try {
      const row = await database.get(
        'SELECT * FROM diary_entries WHERE id = ?',
        [id]
      );
      return row ? new DiaryEntry(row) : null;
    } catch (error) {
      throw error;
    }
  }

  // 根据用户ID和记录ID查找（确保用户只能访问自己的记录）
  static async findByIdAndUserId(id, user_id) {
    try {
      const row = await database.get(
        'SELECT * FROM diary_entries WHERE id = ? AND user_id = ?',
        [id, user_id]
      );
      return row ? new DiaryEntry(row) : null;
    } catch (error) {
      throw error;
    }
  }

  // 获取用户的所有记录（支持分页和筛选）
  static async findByUserId(user_id, options = {}) {
    try {
      const {
        page = 1,
        limit = 20,
        startDate,
        endDate,
        emotion,
        sortBy = 'date',
        sortOrder = 'DESC'
      } = options;

      const offset = (page - 1) * limit;
      let whereClause = 'WHERE user_id = ?';
      let params = [user_id];

      // 添加日期筛选
      if (startDate) {
        whereClause += ' AND date >= ?';
        params.push(startDate);
      }
      if (endDate) {
        whereClause += ' AND date <= ?';
        params.push(endDate);
      }

      // 添加情绪筛选
      if (emotion) {
        whereClause += ' AND emotion = ?';
        params.push(emotion);
      }

      // 构建排序
      const validSortFields = ['date', 'created_at', 'emotion'];
      const validSortOrders = ['ASC', 'DESC'];
      const orderBy = validSortFields.includes(sortBy) ? sortBy : 'date';
      const order = validSortOrders.includes(sortOrder.toUpperCase()) ? sortOrder.toUpperCase() : 'DESC';

      // 查询记录
      const entries = await database.query(
        `SELECT * FROM diary_entries 
         ${whereClause} 
         ORDER BY ${orderBy} ${order} 
         LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );

      // 查询总数
      const totalResult = await database.get(
        `SELECT COUNT(*) as count FROM diary_entries ${whereClause}`,
        params
      );
      const total = totalResult.count;

      return {
        entries: entries.map(entry => new DiaryEntry(entry)),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page * limit < total,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      throw error;
    }
  }

  // 更新记录
  async update(data) {
    try {
      const { emotion, content, tags } = data;
      const now = new Date().toISOString();
      const tagsJson = tags ? JSON.stringify(tags) : JSON.stringify(this.tags);

      await database.run(
        `UPDATE diary_entries SET 
         emotion = COALESCE(?, emotion),
         content = COALESCE(?, content),
         tags = ?,
         updated_at = ?
         WHERE id = ?`,
        [emotion, content, tagsJson, now, this.id]
      );

      return DiaryEntry.findById(this.id);
    } catch (error) {
      throw error;
    }
  }

  // 删除记录
  async delete() {
    try {
      await database.run('DELETE FROM diary_entries WHERE id = ?', [this.id]);
      return true;
    } catch (error) {
      throw error;
    }
  }

  // 获取用户的情绪统计
  static async getEmotionStats(user_id, startDate, endDate) {
    try {
      let whereClause = 'WHERE user_id = ?';
      let params = [user_id];

      if (startDate) {
        whereClause += ' AND date >= ?';
        params.push(startDate);
      }
      if (endDate) {
        whereClause += ' AND date <= ?';
        params.push(endDate);
      }

      const stats = await database.query(
        `SELECT emotion, COUNT(*) as count 
         FROM diary_entries 
         ${whereClause} 
         GROUP BY emotion 
         ORDER BY count DESC`,
        params
      );

      return stats;
    } catch (error) {
      throw error;
    }
  }

  // 获取用户的标签统计
  static async getTagStats(user_id, startDate, endDate) {
    try {
      let whereClause = 'WHERE user_id = ?';
      let params = [user_id];

      if (startDate) {
        whereClause += ' AND date >= ?';
        params.push(startDate);
      }
      if (endDate) {
        whereClause += ' AND date <= ?';
        params.push(endDate);
      }

      const entries = await database.query(
        `SELECT tags FROM diary_entries ${whereClause}`,
        params
      );

      // 统计标签频率
      const tagCount = {};
      entries.forEach(entry => {
        if (entry.tags) {
          const tags = JSON.parse(entry.tags);
          tags.forEach(tag => {
            tagCount[tag] = (tagCount[tag] || 0) + 1;
          });
        }
      });

      // 转换为数组并排序
      const tagStats = Object.entries(tagCount)
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count);

      return tagStats;
    } catch (error) {
      throw error;
    }
  }

  // 转换为JSON格式
  toJSON() {
    return {
      id: this.id,
      userId: this.user_id,
      emotion: this.emotion,
      content: this.content,
      date: this.date,
      tags: this.tags,
      createdAt: this.created_at,
      updatedAt: this.updated_at
    };
  }
}

module.exports = DiaryEntry;