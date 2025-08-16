const { initDatabase } = require('../database/database');
const User = require('../models/User');
const DiaryEntry = require('../models/DiaryEntry');

// 创建示例数据
async function createSampleData() {
  try {
    console.log('🌱 开始创建示例数据...');

    // 创建示例用户
    const sampleUser = await User.create({
      username: '示例用户',
      email: 'demo@example.com',
      password: 'demo123456'
    });

    console.log('✅ 示例用户创建成功:', sampleUser.email);

    // 创建示例心情记录
    const sampleEntries = [
      {
        user_id: sampleUser.id,
        emotion: 'happy',
        content: '今天心情很好！完成了很多工作，感觉很有成就感。',
        date: '2024-01-15',
        tags: ['工作', '成就感', '开心']
      },
      {
        user_id: sampleUser.id,
        emotion: 'calm',
        content: '今天去公园散步，看到了美丽的夕阳，心情很平静。',
        date: '2024-01-14',
        tags: ['散步', '自然', '平静']
      },
      {
        user_id: sampleUser.id,
        emotion: 'excited',
        content: '收到了心仪已久的工作offer，太兴奋了！',
        date: '2024-01-13',
        tags: ['工作', '机会', '兴奋']
      },
      {
        user_id: sampleUser.id,
        emotion: 'grateful',
        content: '和朋友聚餐，感谢有这么好的朋友陪伴。',
        date: '2024-01-12',
        tags: ['朋友', '聚餐', '感恩']
      },
      {
        user_id: sampleUser.id,
        emotion: 'anxious',
        content: '明天有重要的面试，有点紧张，但也很期待。',
        date: '2024-01-11',
        tags: ['面试', '紧张', '期待']
      }
    ];

    for (const entryData of sampleEntries) {
      await DiaryEntry.create(entryData);
    }

    console.log(`✅ 创建了 ${sampleEntries.length} 条示例心情记录`);
    console.log('\n📋 示例账户信息:');
    console.log('邮箱: demo@example.com');
    console.log('密码: demo123456');
    console.log('\n🎉 示例数据创建完成！');

  } catch (error) {
    if (error.message === '邮箱已被注册') {
      console.log('ℹ️  示例用户已存在，跳过创建');
    } else {
      console.error('❌ 创建示例数据失败:', error.message);
      throw error;
    }
  }
}

// 主函数
async function main() {
  try {
    console.log('🚀 开始初始化数据库...');
    
    // 初始化数据库表
    await initDatabase();
    console.log('✅ 数据库表初始化完成');
    
    // 询问是否创建示例数据
    const args = process.argv.slice(2);
    const shouldCreateSample = args.includes('--sample') || args.includes('-s');
    
    if (shouldCreateSample) {
      await createSampleData();
    } else {
      console.log('\nℹ️  如需创建示例数据，请运行:');
      console.log('npm run init-db -- --sample');
    }
    
    console.log('\n🎉 数据库初始化完成！');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ 数据库初始化失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  // 加载环境变量
  require('dotenv').config();
  main();
}

module.exports = {
  initDatabase,
  createSampleData
};