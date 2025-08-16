const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const { database } = require('../database/database');

class User {
  constructor(data) {
    this.id = data.id;
    this.username = data.username;
    this.email = data.email;
    this.password_hash = data.password_hash;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // 创建新用户
  static async create({ username, email, password }) {
    try {
      // 检查邮箱是否已存在
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        throw new Error('邮箱已被注册');
      }

      // 加密密码
      const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
      const password_hash = await bcrypt.hash(password, saltRounds);

      const id = uuidv4();
      const now = new Date().toISOString();

      await database.run(
        `INSERT INTO users (id, username, email, password_hash, created_at, updated_at) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, username, email, password_hash, now, now]
      );

      return User.findById(id);
    } catch (error) {
      throw error;
    }
  }

  // 根据ID查找用户
  static async findById(id) {
    try {
      const row = await database.get(
        'SELECT * FROM users WHERE id = ?',
        [id]
      );
      return row ? new User(row) : null;
    } catch (error) {
      throw error;
    }
  }

  // 根据邮箱查找用户
  static async findByEmail(email) {
    try {
      const row = await database.get(
        'SELECT * FROM users WHERE email = ?',
        [email]
      );
      return row ? new User(row) : null;
    } catch (error) {
      throw error;
    }
  }

  // 验证密码
  async validatePassword(password) {
    try {
      return await bcrypt.compare(password, this.password_hash);
    } catch (error) {
      throw error;
    }
  }

  // 更新用户信息
  async update(data) {
    try {
      const { username, email } = data;
      const now = new Date().toISOString();
      
      // 如果更新邮箱，检查是否已存在
      if (email && email !== this.email) {
        const existingUser = await User.findByEmail(email);
        if (existingUser) {
          throw new Error('邮箱已被注册');
        }
      }

      await database.run(
        `UPDATE users SET 
         username = COALESCE(?, username),
         email = COALESCE(?, email),
         updated_at = ?
         WHERE id = ?`,
        [username, email, now, this.id]
      );

      return User.findById(this.id);
    } catch (error) {
      throw error;
    }
  }

  // 删除用户
  async delete() {
    try {
      await database.run('DELETE FROM users WHERE id = ?', [this.id]);
      return true;
    } catch (error) {
      throw error;
    }
  }

  // 获取用户的公开信息（不包含密码）
  toJSON() {
    return {
      id: this.id,
      username: this.username,
      email: this.email,
      createdAt: this.created_at,
      updatedAt: this.updated_at
    };
  }

  // 获取所有用户（管理员功能）
  static async findAll(page = 1, limit = 20) {
    try {
      const offset = (page - 1) * limit;
      
      const users = await database.query(
        `SELECT * FROM users 
         ORDER BY created_at DESC 
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );

      const totalResult = await database.get('SELECT COUNT(*) as count FROM users');
      const total = totalResult.count;

      return {
        users: users.map(user => new User(user)),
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
}

module.exports = User;