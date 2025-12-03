import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';
import { PrometheusExporter } from '@opentelemetry/exporter-prometheus';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { MongoDBInstrumentation } from '@opentelemetry/instrumentation-mongodb';
import { RedisInstrumentation } from '@opentelemetry/instrumentation-redis';

// OpenTelemetry configuration
export function setupTelemetry() {
  // Configurar o exporter do Prometheus para métricas
  const prometheusExporter = new PrometheusExporter({
    port: 9464, // Porta padrão para métricas do Prometheus
    endpoint: '/metrics',
  });

  // Configurar o exporter do Tempo para traces
  const traceExporter = new OTLPTraceExporter({
    url: 'http://tempo:4318/v1/traces', // Endpoint HTTP do Tempo
    headers: {},
  });

  // Configurar o processador de spans em lote
  const spanProcessor = new BatchSpanProcessor(traceExporter);

  // Configurar o SDK do Node.js
  const sdk = new NodeSDK({
    resource: new Resource({
      [SemanticResourceAttributes.SERVICE_NAME]: 'investment-portfolio-api',
      [SemanticResourceAttributes.SERVICE_VERSION]: '1.0.0',
      [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: process.env.NODE_ENV || 'development',
    }),
    metricReader: prometheusExporter,
    spanProcessor: spanProcessor,
    instrumentations: [
      getNodeAutoInstrumentations({
        '@opentelemetry/instrumentation-express': {
          requestHook: (span, info) => {
            span.setAttribute('http.request.body', JSON.stringify(info.request.body || {}));
            span.setAttribute('http.request.headers', JSON.stringify(info.request.headers || {}));
          },
        },
      }),
    ],
  });

  // Registrar instrumentações adicionais
  registerInstrumentations({
    instrumentations: [
      new ExpressInstrumentation({
        requestHook: (span, info) => {
          span.setAttribute('express.route', info.request.route?.path || 'unknown');
          span.setAttribute('express.method', info.request.method);
          span.setAttribute('user.id', (info.request as any).user?.id || 'anonymous');
        },
      }),
      new HttpInstrumentation({
        requestHook: (span, request) => {
          span.setAttribute('http.url', (request as any).url || 'unknown');
          span.setAttribute('http.method', (request as any).method || 'unknown');
        },
      }),
      new MongoDBInstrumentation({}),
      new RedisInstrumentation({}),
    ],
  });

  // Inicializar o SDK
  sdk.start();

  // Configurar graceful shutdown
  process.on('SIGTERM', () => {
    sdk.shutdown()
      .then(() => console.log('Telemetry SDK terminated'))
      .catch((error) => console.log('Error terminating telemetry SDK', error))
      .finally(() => process.exit(0));
  });

  console.log('OpenTelemetry SDK initialized with Prometheus exporter and Tempo traces');
  return sdk;
}

// Function to get custom metrics
export function getCustomMetrics() {
  return {
    // Custom business metrics can be added here
    // Example: transactions per minute, average account balance, etc.
  };
} 
