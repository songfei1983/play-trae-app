#!/usr/bin/env node

// 测试脚本：验证trace功能是否正常工作
const http = require('http');
const { performance } = require('perf_hooks');

// 配置
const BACKEND_URL = 'http://localhost:3001';
const GRAFANA_URL = 'http://localhost:3003';
const TEMPO_URL = 'http://localhost:3201';

console.log('🧪 开始测试分布式追踪功能...');
console.log('=' .repeat(50));

// 测试函数
async function makeRequest(url, description) {
  return new Promise((resolve, reject) => {
    const startTime = performance.now();
    
    const req = http.get(url, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        const endTime = performance.now();
        const duration = Math.round(endTime - startTime);
        
        console.log(`✅ ${description}`);
        console.log(`   状态码: ${res.statusCode}`);
        console.log(`   响应时间: ${duration}ms`);
        
        // 检查trace相关的响应头
        if (res.headers['x-trace-id']) {
          console.log(`   🔍 Trace ID: ${res.headers['x-trace-id']}`);
        }
        if (res.headers['x-span-id']) {
          console.log(`   🔍 Span ID: ${res.headers['x-span-id']}`);
        }
        
        try {
          const jsonData = JSON.parse(data);
          if (jsonData.trace) {
            console.log(`   📊 追踪信息: TraceID=${jsonData.trace.traceId}`);
          }
          if (jsonData.tracing) {
            console.log(`   🔧 追踪配置: 启用=${jsonData.tracing.enabled}, 端点=${jsonData.tracing.endpoint}`);
          }
        } catch (e) {
          // 非JSON响应，忽略
        }
        
        console.log('');
        resolve({ statusCode: res.statusCode, data, headers: res.headers });
      });
    });
    
    req.on('error', (err) => {
      console.log(`❌ ${description} - 错误: ${err.message}`);
      console.log('');
      reject(err);
    });
    
    req.setTimeout(5000, () => {
      console.log(`⏰ ${description} - 超时`);
      console.log('');
      req.destroy();
      reject(new Error('Request timeout'));
    });
  });
}

// 主测试函数
async function runTests() {
  const tests = [
    {
      url: `${BACKEND_URL}/api/health`,
      description: '后端健康检查 (应该包含trace信息)'
    },
    {
      url: `${TEMPO_URL}/api/search/tags`,
      description: 'Tempo API连接测试'
    },
    {
      url: `${GRAFANA_URL}/api/health`,
      description: 'Grafana健康检查'
    }
  ];
  
  for (const test of tests) {
    try {
      await makeRequest(test.url, test.description);
      await new Promise(resolve => setTimeout(resolve, 1000)); // 等待1秒
    } catch (error) {
      // 错误已经在makeRequest中处理
    }
  }
  
  console.log('🎯 测试建议:');
  console.log('1. 检查后端是否返回了Trace ID和Span ID');
  console.log('2. 在Grafana中访问 http://localhost:3003/explore');
  console.log('3. 选择Tempo数据源，搜索上面显示的Trace ID');
  console.log('4. 如果找不到trace，检查Tempo日志: docker-compose logs tempo');
  console.log('5. 检查后端日志: docker-compose logs backend');
  console.log('');
  console.log('🔗 有用的链接:');
  console.log(`   Grafana: ${GRAFANA_URL}`);
  console.log(`   Tempo API: ${TEMPO_URL}`);
  console.log(`   后端健康检查: ${BACKEND_URL}/api/health`);
}

// 运行测试
runTests().catch(console.error);