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
const traceExporter = new OTLPTraceExporter({
  url: process.env.TEMPO_ENDPOINT || 'http://localhost:4318/v1/traces',
});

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
sdk.start();

console.log('OpenTelemetry tracing initialized successfully');

// 优雅关闭
process.on('SIGTERM', () => {
  sdk.shutdown()
    .then(() => console.log('Tracing terminated'))
    .catch((error) => console.log('Error terminating tracing', error))
    .finally(() => process.exit(0));
});

module.exports = sdk;