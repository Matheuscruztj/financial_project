module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '../../..',
  roots: ['<rootDir>/src/test/e2e'],
  testMatch: ['**/?(*.)+(spec|test).ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: { types: ['jest', 'node'] } }],
  },
  setupFilesAfterEnv: ['<rootDir>/src/test/jest.setup.ts', '<rootDir>/src/test/e2e/setup.ts'],
  globalSetup: '<rootDir>/src/test/e2e/global-setup.ts',
  globalTeardown: '<rootDir>/src/test/e2e/global-teardown.ts',
  testTimeout: 30000,
};
