const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
const { resourceFromAttributes } = require('@opentelemetry/resources');
const {
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
  ATTR_DEPLOYMENT_ENVIRONMENT,
} = require('@opentelemetry/semantic-conventions');

// 创建追踪导出器，指向Grafana Tempo
const otlpEndpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318';
const traceExporter = new OTLPTraceExporter({
  url: `${otlpEndpoint}/v1/traces`,
});

console.log(`🔍 OpenTelemetry配置: 导出端点 = ${otlpEndpoint}/v1/traces`);

// 创建资源信息
const resource = resourceFromAttributes({
  [ATTR_SERVICE_NAME]: process.env.SERVICE_NAME || 'mood-diary-api',
  [ATTR_SERVICE_VERSION]: process.env.SERVICE_VERSION || '1.0.0',
  [ATTR_DEPLOYMENT_ENVIRONMENT]: process.env.NODE_ENV || 'development',
});

// 创建并配置NodeSDK
const sdk = new NodeSDK({
  resource,
  traceExporter,
  instrumentations: [
    getNodeAutoInstrumentations({
      // 禁用文件系统追踪，避免过多噪音
      '@opentelemetry/instrumentation-fs': {
        enabled: false,
      },
      // 启用HTTP和Express追踪
      '@opentelemetry/instrumentation-http': {
        enabled: true,
        requestHook: (span, request) => {
          span.setAttributes({
            'http.request.header.user-agent': request.headers['user-agent'],
            'http.request.header.content-type': request.headers['content-type'],
          });
        },
        responseHook: (span, response) => {
          span.setAttributes({
            'http.response.status_code': response.statusCode,
            'http.response.header.content-type': response.getHeader('content-type'),
          });
        },
      },
      '@opentelemetry/instrumentation-express': {
        enabled: true,
      },
    }),
  ],
});

// 初始化追踪
try {
  sdk.start();
  console.log('✅ OpenTelemetry追踪初始化成功');
  console.log(`📡 追踪数据将发送到: ${otlpEndpoint}/v1/traces`);
  console.log(`🏷️  服务名称: ${resource.attributes[ATTR_SERVICE_NAME]}`);
  console.log(`📦 服务版本: ${resource.attributes[ATTR_SERVICE_VERSION]}`);
  console.log(`🌍 部署环境: ${resource.attributes[ATTR_DEPLOYMENT_ENVIRONMENT]}`);
} catch (error) {
  console.error('❌ OpenTelemetry追踪初始化失败:', error);
  throw error;
}

// 优雅关闭
process.on('SIGTERM', () => {
  sdk.shutdown()
    .then(() => console.log('Tracing terminated'))
    .catch((error) => console.log('Error terminating tracing', error))
    .finally(() => process.exit(0));
});

module.exports = sdk;