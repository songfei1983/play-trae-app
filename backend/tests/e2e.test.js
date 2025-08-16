const axios = require('axios');
const { expect } = require('chai');
require('./setup'); // 引入测试设置

const BASE_URL = 'http://localhost:3000';
const API_URL = `${BASE_URL}/api`;

// 测试数据
const testUser = {
  username: 'testuser_e2e',
  email: 'testuser_e2e@example.com',
  password: 'TestPassword123!'
};

let authToken = '';
let userId = '';
let entryId = '';

describe('心情日记 API E2E 测试', function() {
  this.timeout(10000);

  // 在所有测试开始前清理测试用户
  before(async function() {
    const { database } = require('../src/database/database');
    try {
      // 删除测试用户及其相关数据
      await database.run('DELETE FROM diary_entries WHERE user_id IN (SELECT id FROM users WHERE email = ?)', [testUser.email]);
      await database.run('DELETE FROM users WHERE email = ?', [testUser.email]);
    } catch (error) {
      // 忽略删除错误，可能是用户不存在
    }
  });

  describe('健康检查', function() {
    it('应该返回健康状态', async function() {
      const response = await axios.get(`${BASE_URL}/api/health`);
      expect(response.status).to.equal(200);
      expect(response.data).to.have.property('success', true);
      expect(response.data).to.have.property('message', '服务运行正常');
      expect(response.data).to.have.property('timestamp');
    });
  });

  describe('认证 API', function() {
    describe('POST /api/auth/register - 用户注册', function() {
      it('应该成功注册新用户', async function() {
        const response = await axios.post(`${API_URL}/auth/register`, testUser);
        expect(response.status).to.equal(201);
        expect(response.data).to.have.property('success', true);
        expect(response.data.data).to.have.property('user');
        expect(response.data.data).to.have.property('token');
        expect(response.data.data.user).to.have.property('id');
        expect(response.data.data.user.email).to.equal(testUser.email);
        
        // 保存用户信息用于后续测试
        authToken = response.data.data.token;
        userId = response.data.data.user.id;
      });

      it('应该拒绝重复邮箱注册', async function() {
        try {
          await axios.post(`${API_URL}/auth/register`, testUser);
          expect.fail('应该抛出错误');
        } catch (error) {
          expect(error.response.status).to.equal(409);
        }
      });
    });

    describe('POST /api/auth/login - 用户登录', function() {
      it('应该成功登录', async function() {
        const response = await axios.post(`${API_URL}/auth/login`, {
          email: testUser.email,
          password: testUser.password
        });
        expect(response.status).to.equal(200);
        expect(response.data).to.have.property('success', true);
        expect(response.data.data).to.have.property('user');
        expect(response.data.data).to.have.property('token');
        
        // 更新token
        authToken = response.data.data.token;
      });

      it('应该拒绝错误密码', async function() {
        try {
          await axios.post(`${API_URL}/auth/login`, {
            email: testUser.email,
            password: 'wrongpassword'
          });
          expect.fail('应该抛出错误');
        } catch (error) {
          expect(error.response.status).to.equal(401);
        }
      });
    });

    describe('GET /api/auth/me - 获取当前用户信息', function() {
      it('应该返回当前用户信息', async function() {
        const response = await axios.get(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        expect(response.status).to.equal(200);
        expect(response.data).to.have.property('success', true);
        expect(response.data.data).to.have.property('user');
        expect(response.data.data.user.email).to.equal(testUser.email);
      });

      it('应该拒绝无效token', async function() {
        try {
          await axios.get(`${API_URL}/auth/me`, {
            headers: { Authorization: 'Bearer invalid-token' }
          });
          expect.fail('应该抛出错误');
        } catch (error) {
          expect(error.response.status).to.equal(401);
        }
      });
    });

    describe('PUT /api/auth/me - 更新用户信息', function() {
      it('应该成功更新用户信息', async function() {
        const updateData = {
          username: 'updated_username'
        };
        
        const response = await axios.put(`${API_URL}/auth/me`, updateData, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        expect(response.status).to.equal(200);
        expect(response.data).to.have.property('success', true);
        expect(response.data.data.user.username).to.equal(updateData.username);
      });
    });

    describe('GET /api/auth/verify - 验证token', function() {
      it('应该验证有效token', async function() {
        const response = await axios.get(`${API_URL}/auth/verify`, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        expect(response.status).to.equal(200);
        expect(response.data).to.have.property('success', true);
        expect(response.data.data).to.have.property('user');
        expect(response.data.data.user).to.have.property('email');
      });
    });

    describe('POST /api/auth/refresh - 刷新token', function() {
      it('应该刷新token', async function() {
        const response = await axios.post(`${API_URL}/auth/refresh`, {}, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        expect(response.status).to.equal(200);
        expect(response.data).to.have.property('success', true);
        expect(response.data.data).to.have.property('token');
        
        // 更新token
        authToken = response.data.data.token;
      });
    });
  });

  describe('心情记录 API', function() {
    describe('POST /api/entries - 创建心情记录', function() {
      it('应该成功创建心情记录', async function() {
        const entryData = {
          emotion: 'happy',
          content: '今天心情很好，完成了很多工作！',
          date: '2024-12-01',
          tags: ['工作', '开心']
        };
        
        const response = await axios.post(`${API_URL}/entries`, entryData, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        expect(response.status).to.equal(201);
        expect(response.data).to.have.property('success', true);
        expect(response.data.data).to.have.property('id');
        expect(response.data.data.emotion).to.equal(entryData.emotion);
        expect(response.data.data.content).to.equal(entryData.content);
        
        // 保存记录ID用于后续测试
        entryId = response.data.data.id;
      });
    });

    describe('GET /api/entries - 获取心情记录列表', function() {
      it('应该返回用户的心情记录', async function() {
        const response = await axios.get(`${API_URL}/entries`, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        expect(response.status).to.equal(200);
        expect(response.data).to.have.property('success', true);
        expect(response.data.data).to.have.property('entries');
        expect(response.data.data).to.have.property('pagination');
        expect(response.data.data.entries).to.be.an('array');
        expect(response.data.data.entries.length).to.be.greaterThan(0);
      });
    });

    describe('GET /api/entries/:id - 获取单个心情记录', function() {
      it('应该返回指定的心情记录', async function() {
        const response = await axios.get(`${API_URL}/entries/${entryId}`, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        expect(response.status).to.equal(200);
        expect(response.data).to.have.property('success', true);
        expect(response.data.data).to.have.property('id', entryId);
      });
    });

    describe('PUT /api/entries/:id - 更新心情记录', function() {
      it('应该成功更新心情记录', async function() {
        const updateData = {
          emotion: 'excited',
          content: '更新后的内容：今天特别兴奋！',
          tags: ['兴奋', '更新']
        };
        
        const response = await axios.put(`${API_URL}/entries/${entryId}`, updateData, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        expect(response.status).to.equal(200);
        expect(response.data).to.have.property('success', true);
        expect(response.data.data.emotion).to.equal(updateData.emotion);
        expect(response.data.data.content).to.equal(updateData.content);
      });
    });

    describe('GET /api/entries/search - 搜索心情记录', function() {
      it('应该根据关键词搜索记录', async function() {
        const response = await axios.get(`${API_URL}/entries/search?q=test`, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        expect(response.status).to.equal(200);
        expect(response.data).to.have.property('success', true);
        expect(response.data.data).to.have.property('entries');
        expect(response.data.data.entries).to.be.an('array');
      });
    });

    describe('统计 API', function() {
      describe('GET /api/entries/stats/emotions - 情绪统计', function() {
        it('应该返回情绪统计数据', async function() {
          const response = await axios.get(`${API_URL}/entries/stats/emotions`, {
            headers: { Authorization: `Bearer ${authToken}` }
          });
          expect(response.status).to.equal(200);
          expect(response.data).to.have.property('success', true);
          expect(response.data.data).to.have.property('emotions');
          expect(response.data.data.emotions).to.be.an('array');
        });
      });

      describe('GET /api/entries/stats/tags - 标签统计', function() {
        it('应该返回标签统计数据', async function() {
          const response = await axios.get(`${API_URL}/entries/stats/tags`, {
            headers: { Authorization: `Bearer ${authToken}` }
          });
          expect(response.status).to.equal(200);
          expect(response.data).to.have.property('success', true);
          expect(response.data.data).to.have.property('tags');
          expect(response.data.data.tags).to.be.an('array');
        });
      });

      describe('GET /api/entries/stats/trends - 心情趋势', function() {
        it('应该返回心情趋势数据', async function() {
          const response = await axios.get(`${API_URL}/entries/stats/trends`, {
            headers: { Authorization: `Bearer ${authToken}` }
          });
          expect(response.status).to.equal(200);
          expect(response.data).to.have.property('success', true);
          expect(response.data.data).to.have.property('trends');
          expect(response.data.data).to.have.property('groupBy');
        });
      });
    });

    describe('DELETE /api/entries/:id - 删除心情记录', function() {
      it('应该成功删除心情记录', async function() {
        const response = await axios.delete(`${API_URL}/entries/${entryId}`, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        expect(response.status).to.equal(200);
        expect(response.data).to.have.property('success', true);
        expect(response.data).to.have.property('message', '记录删除成功');
      });
    });
  });

  describe('注销测试', function() {
    it('应该成功注销', async function() {
      const response = await axios.post(`${API_URL}/auth/logout`, {}, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      expect(response.status).to.equal(200);
      expect(response.data).to.have.property('success', true);
      expect(response.data).to.have.property('message', '注销成功');
    });
  });
});