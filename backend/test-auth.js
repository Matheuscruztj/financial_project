const axios = require('axios');

const BASE_URL = 'http://localhost:3001/api';

async function testAuth() {
  console.log('🧪 Testing Auth System...\n');

  // Generate unique email for this test run
  const timestamp = Date.now();
  const testEmail = `test${timestamp}@example.com`;

  try {
    // Test 1: Register a new user
    console.log('1. Testing user registration...');
    const registerData = {
      name: 'Test User',
      email: testEmail,
      password: 'TestPass123'
    };

    const registerResponse = await axios.post(`${BASE_URL}/auth/register`, registerData);
    console.log('✅ Registration successful:', registerResponse.data.message);
    console.log('   User ID:', registerResponse.data.user.id);
    console.log('   Access Token:', registerResponse.data.accessToken.substring(0, 20) + '...');
    console.log('   Refresh Token:', registerResponse.data.refreshToken.substring(0, 20) + '...\n');

    const { accessToken, refreshToken } = registerResponse.data;

    // Test 2: Login with the same user
    console.log('2. Testing user login...');
    const loginData = {
      email: testEmail,
      password: 'TestPass123'
    };

    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, loginData);
    console.log('✅ Login successful:', loginResponse.data.message);
    console.log('   User ID:', loginResponse.data.user.id);
    console.log('   Access Token:', loginResponse.data.accessToken.substring(0, 20) + '...\n');

    // Test 3: Get user info with token
    console.log('3. Testing get user info...');
    const userResponse = await axios.get(`${BASE_URL}/auth/me`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });
    console.log('✅ Get user info successful');
    console.log('   User:', userResponse.data.user.name, `(${userResponse.data.user.email})\n`);

    // Test 4: Refresh token
    console.log('4. Testing token refresh...');
    const refreshResponse = await axios.post(`${BASE_URL}/auth/refresh`, {
      refreshToken: refreshToken
    });
    console.log('✅ Token refresh successful:', refreshResponse.data.message);
    console.log('   New Access Token:', refreshResponse.data.accessToken.substring(0, 20) + '...\n');

    // Test 5: Logout
    console.log('5. Testing logout...');
    const logoutResponse = await axios.post(`${BASE_URL}/auth/logout`, {
      refreshToken: refreshToken
    });
    console.log('✅ Logout successful:', logoutResponse.data.message + '\n');

    // Test 6: Try to use expired refresh token
    console.log('6. Testing expired refresh token...');
    try {
      await axios.post(`${BASE_URL}/auth/refresh`, {
        refreshToken: refreshToken
      });
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('✅ Correctly rejected expired refresh token');
        console.log('   Error:', error.response.data.message + '\n');
      } else {
        console.log('❌ Unexpected error:', error.message + '\n');
      }
    }

    // Test 7: Try to register with existing email
    console.log('7. Testing duplicate email registration...');
    try {
      await axios.post(`${BASE_URL}/auth/register`, registerData);
    } catch (error) {
      if (error.response && error.response.status === 400) {
        console.log('✅ Correctly rejected duplicate email');
        console.log('   Error:', error.response.data.message + '\n');
      } else {
        console.log('❌ Unexpected error:', error.message + '\n');
      }
    }

    // Test 8: Try to login with wrong password
    console.log('8. Testing wrong password login...');
    try {
      await axios.post(`${BASE_URL}/auth/login`, {
        email: testEmail,
        password: 'WrongPassword123'
      });
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('✅ Correctly rejected wrong password');
        console.log('   Error:', error.response.data.message + '\n');
      } else {
        console.log('❌ Unexpected error:', error.message + '\n');
      }
    }

    console.log('🎉 All auth tests completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
  }
}

// Run the test
testAuth(); 