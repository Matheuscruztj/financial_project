// Mock para telemetria durante testes
export const setupTelemetry = jest.fn(() => {
  console.log('Mock telemetry setup called');
});

export const metricsMiddleware = jest.fn((req: any, res: any, next: any) => {
  next();
});

export const createMetrics = jest.fn(() => ({
  httpRequestDuration: {
    observe: jest.fn()
  },
  httpRequestTotal: {
    inc: jest.fn()
  },
  activeConnections: {
    set: jest.fn()
  }
})); 