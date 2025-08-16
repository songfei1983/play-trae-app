const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || './data/mood_diary.db';

// 确保数据目录存在
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

class Database {
  constructor() {
    this.db = null;
  }

  // 获取数据库连接
  getConnection() {
    if (!this.db) {
      this.db = new sqlite3.Database(DB_PATH, (err) => {
        if (err) {
          console.error('❌ 数据库连接失败:', err.message);
          throw err;
        }
        console.log('✅ 已连接到SQLite数据库');
      });
      
      // 启用外键约束
      this.db.run('PRAGMA foreign_keys = ON');
    }
    return this.db;
  }

  // 执行查询
  async query(sql, params = []) {
    return new Promise((resolve, reject) => {
      const db = this.getConnection();
      db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // 执行单条查询
  async get(sql, params = []) {
    return new Promise((resolve, reject) => {
      const db = this.getConnection();
      db.get(sql, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  // 执行插入/更新/删除
  async run(sql, params = []) {
    return new Promise((resolve, reject) => {
      const db = this.getConnection();
      db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({
            lastID: this.lastID,
            changes: this.changes
          });
        }
      });
    });
  }

  // 关闭数据库连接
  close() {
    if (this.db) {
      this.db.close((err) => {
        if (err) {
          console.error('❌ 关闭数据库连接失败:', err.message);
        } else {
          console.log('✅ 数据库连接已关闭');
        }
      });
      this.db = null;
    }
  }
}

// 创建数据库实例
const database = new Database();

// 初始化数据库表
async function initDatabase() {
  try {
    // 创建用户表
    await database.run(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 创建心情记录表
    await database.run(`
      CREATE TABLE IF NOT EXISTS diary_entries (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        emotion TEXT NOT NULL CHECK (emotion IN ('happy', 'sad', 'angry', 'anxious', 'calm', 'excited', 'grateful', 'lonely')),
        content TEXT NOT NULL,
        date DATE NOT NULL,
        tags TEXT, -- JSON字符串存储标签数组
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);

    // 创建索引
    await database.run('CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)');
    await database.run('CREATE INDEX IF NOT EXISTS idx_entries_user_id ON diary_entries(user_id)');
    await database.run('CREATE INDEX IF NOT EXISTS idx_entries_date ON diary_entries(date)');
    await database.run('CREATE INDEX IF NOT EXISTS idx_entries_emotion ON diary_entries(emotion)');

    console.log('✅ 数据库表创建成功');
  } catch (error) {
    console.error('❌ 数据库初始化失败:', error);
    throw error;
  }
}

module.exports = {
  database,
  initDatabase
};