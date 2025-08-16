const { NodeSDK } = require('@opentelemetry/sdk-node');
const { resourceFromAttributes } = require('@opentelemetry/resources');
const { SEMRESATTRS_SERVICE_NAME, SEMRESATTRS_SERVICE_VERSION, SEMRESATTRS_DEPLOYMENT_ENVIRONMENT } = require('@opentelemetry/semantic-conventions');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-otlp-http');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');

// 检查是否启用追踪
const tracingEnabled = process.env.TRACING_ENABLED === 'true';

if (tracingEnabled) {
  // 配置OTLP导出器
  const traceExporter = new OTLPTraceExporter({
    url: process.env.TEMPO_ENDPOINT || 'http://localhost:4318/v1/traces',
    headers: {},
  });

  // 配置资源信息
  const resource = resourceFromAttributes({
    [SEMRESATTRS_SERVICE_NAME]: process.env.SERVICE_NAME || 'play-trae-api',
    [SEMRESATTRS_SERVICE_VERSION]: process.env.SERVICE_VERSION || '1.0.0',
    [SEMRESATTRS_DEPLOYMENT_ENVIRONMENT]: process.env.NODE_ENV || 'development',
  });

  // 初始化SDK
  const sdk = new NodeSDK({
    resource,
    traceExporter,
    instrumentations: [getNodeAutoInstrumentations({
      // 禁用一些不需要的自动仪表化
      '@opentelemetry/instrumentation-fs': {
        enabled: false,
      },
    })],
  });

  // 启动SDK
  sdk.start();
  console.log('OpenTelemetry追踪已启动，导出到:', process.env.TEMPO_ENDPOINT || 'http://localhost:4318/v1/traces');
  console.log('服务名称:', process.env.SERVICE_NAME || 'play-trae-api');
  console.log('自动仪表化已启用');
  
  // 添加导出器错误处理
  traceExporter.on && traceExporter.on('error', (error) => {
    console.error('追踪导出错误:', error);
  });

  // 优雅关闭
  process.on('SIGTERM', () => {
    sdk.shutdown()
      .then(() => console.log('OpenTelemetry追踪已关闭'))
      .catch((error) => console.log('关闭OpenTelemetry追踪时出错', error))
      .finally(() => process.exit(0));
  });
} else {
  console.log('OpenTelemetry追踪已禁用');
}

module.exports = { tracingEnabled };