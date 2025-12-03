# Test Structure and Best Practices

This document outlines the test structure and best practices for the investment portfolio API system.

## Test Structure

```
src/test/
├── __mocks__/                    # Mock files for external dependencies
│   ├── mongoose.ts              # Mongoose mock
│   ├── models.ts                # Model mocks
│   └── logger.ts                # Logger mock
├── use-cases/                   # Business logic use cases
│   ├── TransactionUseCases.ts   # Transaction business rules
│   ├── AuthUseCases.ts          # Authentication business rules
│   └── BalanceUseCases.ts       # Balance calculation business rules
├── unit/                        # Unit tests
│   ├── services/                # Service layer tests
│   │   ├── TransactionService.test.ts
│   │   └── AuthService.test.ts
│   ├── use-cases/               # Use case tests
│   │   ├── TransactionUseCases.test.ts
│   │   └── AuthUseCases.test.ts
│   ├── strategies/              # Strategy pattern tests
│   │   └── BalanceCalculationStrategy.test.ts
│   └── factories/               # Factory pattern tests
│       └── TransactionFactory.test.ts
├── integration/                 # Integration tests (future)
├── e2e/                        # End-to-end tests (future)
└── setup.ts                    # Test setup configuration
```

## Test Categories

### 1. Unit Tests
- **Purpose**: Test individual functions and classes in isolation
- **Location**: `src/test/unit/`
- **Scope**: Single function, method, or class
- **Dependencies**: Mocked using Jest mocks

### 2. Use Cases
- **Purpose**: Focus on business rules and logic
- **Location**: `src/test/use-cases/`
- **Scope**: Business logic validation and rules
- **Dependencies**: Pure functions, no external dependencies

### 3. Integration Tests (Future)
- **Purpose**: Test interaction between components
- **Location**: `src/test/integration/`
- **Scope**: Service interactions, database operations
- **Dependencies**: Real database, mocked external services

### 4. End-to-End Tests (Future)
- **Purpose**: Test complete user workflows
- **Location**: `src/test/e2e/`
- **Scope**: Full API endpoints and user scenarios
- **Dependencies**: Complete system stack

## Best Practices

### 1. Test Organization

#### File Naming
- Test files should be named `*.test.ts` or `*.spec.ts`
- Test files should be co-located with source files or in dedicated test directories
- Use descriptive names that indicate what is being tested

#### Test Structure
```typescript
describe('ClassName', () => {
  describe('methodName', () => {
    it('should do something when condition is met', () => {
      // Arrange
      const input = 'test';
      
      // Act
      const result = method(input);
      
      // Assert
      expect(result).toBe('expected');
    });
  });
});
```

### 2. Mocking Strategy

#### External Dependencies
- Always mock external dependencies (databases, APIs, file system)
- Use Jest's built-in mocking capabilities
- Create reusable mocks in `__mocks__/` directory

#### Model Mocks
```typescript
export const mockTransaction = {
  find: jest.fn(),
  findOne: jest.fn(),
  findById: jest.fn(),
  aggregate: jest.fn(),
  save: jest.fn(),
  create: jest.fn()
};
```

### 3. Test Data Management

#### Test Data Creation
- Use factory functions for creating test data
- Keep test data realistic but minimal
- Use constants for commonly used test values

#### Test Data Cleanup
- Clean up test data after each test
- Use `beforeEach` and `afterEach` hooks
- Reset mocks between tests

### 4. Assertions

#### Use Descriptive Assertions
```typescript
// Good
expect(result.isValid).toBe(true);
expect(result.errors).toHaveLength(0);

// Avoid
expect(result).toBeTruthy();
```

#### Test Error Cases
```typescript
it('should throw error when input is invalid', async () => {
  await expect(method(invalidInput)).rejects.toThrow('Expected error message');
});
```

### 5. Business Logic Testing

#### Use Cases Pattern
- Extract business logic into pure functions
- Test business rules independently of infrastructure
- Focus on validation, calculations, and business decisions

```typescript
export class TransactionUseCases {
  static validateTransactionData(data: TransactionData): ValidationResult {
    // Pure business logic
  }
  
  static calculateTransactionFee(amount: number, type: string): number {
    // Pure calculation logic
  }
}
```

### 6. Test Coverage

#### Coverage Targets
- Aim for 80% code coverage
- Focus on critical business logic
- Don't test trivial getters/setters

#### Coverage Exclusions
- Configuration files
- Index files
- Test files themselves
- External library code

## Running Tests

### Commands
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- TransactionService.test.ts

# Run tests matching pattern
npm test -- --testNamePattern="should validate"
```

### Test Environment
- Tests run in Node.js environment
- Environment variables are set in `setup.ts`
- Database connections are mocked
- External services are mocked

## Continuous Integration

### Pre-commit Hooks
- Run tests before committing
- Ensure code coverage thresholds are met
- Check for linting errors

### CI Pipeline
- Run all tests on every push
- Generate coverage reports
- Fail build if tests fail
- Fail build if coverage drops below threshold

## Debugging Tests

### Debug Mode
```bash
# Run tests in debug mode
node --inspect-brk node_modules/.bin/jest --runInBand
```

### Console Output
- Tests suppress console output by default
- Use `console.log` in tests for debugging
- Remove debug logs before committing

### Test Isolation
- Each test should be independent
- No shared state between tests
- Reset mocks and data between tests

## Common Patterns

### Async Testing
```typescript
it('should handle async operations', async () => {
  const result = await asyncMethod();
  expect(result).toBeDefined();
});
```

### Mock Verification
```typescript
it('should call external service', async () => {
  await method();
  expect(mockExternalService).toHaveBeenCalledWith(expectedParams);
});
```

### Error Testing
```typescript
it('should handle errors gracefully', async () => {
  mockService.mockRejectedValue(new Error('Service error'));
  
  await expect(method()).rejects.toThrow('Service error');
});
```

## Future Enhancements

### Planned Improvements
1. **Integration Tests**: Add tests for service interactions
2. **E2E Tests**: Add tests for complete user workflows
3. **Performance Tests**: Add tests for performance critical paths
4. **Contract Tests**: Add tests for API contracts
5. **Visual Regression Tests**: Add tests for UI components (if applicable)

### Test Data Management
1. **Test Database**: Set up dedicated test database
2. **Fixtures**: Create reusable test data fixtures
3. **Factories**: Implement test data factories
4. **Seeders**: Create database seeders for test data

This test structure ensures comprehensive coverage of the system while maintaining good separation of concerns and following industry best practices. 