# Authentication System Documentation

## Overview

The authentication system has been completely rebuilt to provide a robust, secure, and scalable solution for user authentication. The system uses JWT tokens with refresh token rotation for enhanced security.

## Architecture

### Components

1. **AuthService** (`src/services/authService.ts`) - Core business logic
2. **Auth Middleware** (`src/middleware/auth.ts`) - JWT validation and token management
3. **Auth Routes** (`src/routes/auth.ts`) - HTTP endpoints
4. **User Model** (`src/models/User.ts`) - User data model with password hashing
5. **RefreshToken Model** (`src/models/RefreshToken.ts`) - Refresh token storage

### Security Features

- **Password Hashing**: bcrypt with 12 salt rounds
- **JWT Tokens**: Short-lived access tokens (15 minutes)
- **Refresh Tokens**: Long-lived refresh tokens (30 days) with rotation
- **Rate Limiting**: Separate limits for login and registration
- **Input Validation**: Comprehensive validation with express-validator
- **Error Handling**: Consistent error response format

## API Endpoints

### POST /api/auth/register

Register a new user.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Validation Rules:**
- Name: 2-100 characters, letters and spaces only
- Email: Valid email format
- Password: Minimum 6 characters, must contain lowercase, uppercase, and number

**Response (201):**
```json
{
  "message": "User registered successfully",
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "abc123...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### POST /api/auth/login

Authenticate a user.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Response (200):**
```json
{
  "message": "Login successful",
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "abc123...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### POST /api/auth/refresh

Refresh access token using refresh token.

**Request Body:**
```json
{
  "refreshToken": "abc123..."
}
```

**Response (200):**
```json
{
  "message": "Token refreshed successfully",
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "def456..."
}
```

### POST /api/auth/logout

Logout user by revoking refresh token.

**Request Body:**
```json
{
  "refreshToken": "abc123..."
}
```

**Response (200):**
```json
{
  "message": "Logout successful"
}
```

### GET /api/auth/me

Get current user information.

**Headers:**
```
Authorization: Bearer <accessToken>
```

**Response (200):**
```json
{
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

## Error Response Format

All endpoints return consistent error responses:

```json
{
  "extra": null,
  "message": "Error description",
  "messageId": "auth.error_type",
  "statusCode": 400,
  "traceID": "optional-trace-id"
}
```

### Common Error Codes

- `auth.validation_error` - Input validation failed
- `auth.user_exists` - User already exists
- `auth.invalid_credentials` - Invalid email or password
- `auth.invalid_token` - Invalid or expired token
- `auth.invalid_refresh_token` - Invalid refresh token
- `auth.no_token` - No token provided
- `auth.rate_limit_exceeded` - Too many requests
- `auth.registration_limit_exceeded` - Too many registration attempts

## Rate Limiting

- **Login**: 5 attempts per 15 minutes per IP
- **Registration**: 3 attempts per hour per IP

## Token Management

### Access Tokens
- **Lifetime**: 15 minutes
- **Purpose**: API authentication
- **Storage**: Client-side (memory/localStorage)

### Refresh Tokens
- **Lifetime**: 30 days
- **Purpose**: Token renewal
- **Storage**: Database with TTL index
- **Rotation**: New refresh token issued on each refresh

## Security Considerations

1. **Password Requirements**: Minimum 6 characters with complexity requirements
2. **Token Security**: Short-lived access tokens with automatic refresh
3. **Rate Limiting**: Prevents brute force attacks
4. **Input Validation**: Comprehensive validation on all inputs
5. **Error Handling**: No sensitive information leaked in errors
6. **Database Indexes**: Optimized queries for performance

## Usage Examples

### Frontend Integration

```javascript
// Register user
const register = async (userData) => {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData)
  });
  return response.json();
};

// Login user
const login = async (credentials) => {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  });
  return response.json();
};

// Make authenticated request
const makeAuthenticatedRequest = async (url, token) => {
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  return response.json();
};

// Refresh token
const refreshToken = async (refreshToken) => {
  const response = await fetch('/api/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken })
  });
  return response.json();
};
```

### Token Refresh Strategy

```javascript
// Automatic token refresh
const apiClient = {
  async request(url, options = {}) {
    const token = localStorage.getItem('accessToken');
    
    if (token) {
      options.headers = {
        ...options.headers,
        'Authorization': `Bearer ${token}`
      };
    }
    
    try {
      const response = await fetch(url, options);
      
      if (response.status === 401) {
        // Token expired, try to refresh
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          const refreshResponse = await fetch('/api/auth/refresh', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken })
          });
          
          if (refreshResponse.ok) {
            const { accessToken, refreshToken: newRefreshToken } = await refreshResponse.json();
            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('refreshToken', newRefreshToken);
            
            // Retry original request
            options.headers['Authorization'] = `Bearer ${accessToken}`;
            return fetch(url, options);
          }
        }
      }
      
      return response;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }
};
```

## Testing

Run the auth system test:

```bash
npm install axios
node test-auth.js
```

This will test all auth endpoints and verify the system is working correctly.

## Environment Variables

Required environment variables:

```env
JWT_SECRET=your-secret-key-here
MONGODB_URI=mongodb://localhost:27017/your-database
```

## Database Schema

### Users Collection
```javascript
{
  _id: ObjectId,
  name: String,
  email: String (unique),
  password: String (hashed),
  accounts: [ObjectId],
  createdAt: Date,
  updatedAt: Date
}
```

### RefreshTokens Collection
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  token: String (unique),
  expiresAt: Date,
  isRevoked: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

## Migration Notes

The auth system has been completely rebuilt with the following improvements:

1. **Consistent Error Format**: All errors now follow the same structure
2. **Better Validation**: Enhanced input validation with specific error messages
3. **Rate Limiting**: Separate limits for different auth operations
4. **Service Layer**: Clean separation of business logic
5. **Enhanced Security**: Better password requirements and token management
6. **Improved Logging**: Better error tracking and debugging
7. **Database Optimization**: Added indexes for better performance

The system is now more robust, secure, and maintainable.

