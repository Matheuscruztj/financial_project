const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
let authToken = '';

// Função para fazer login e obter token
async function login() {
  try {
    const response = await axios.post(`${BASE_URL}/api/auth/login`, {
      email: 'test@example.com',
      password: 'password123'
    });
    authToken = response.data.accessToken;
    console.log('✅ Login realizado com sucesso');
    return response.data.accessToken;
  } catch (error) {
    console.error('❌ Erro no login:', error.response?.data || error.message);
    throw error;
  }
}

// Função para testar cálculo de saldo
async function testBalanceCalculation(accountId) {
  try {
    const response = await axios.get(`${BASE_URL}/api/aggregation/balance/${accountId}`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    console.log('✅ Cálculo de saldo:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Erro no cálculo de saldo:', error.response?.data || error.message);
  }
}

// Função para testar geração de extrato
async function testStatementGeneration(accountId) {
  try {
    const startDate = new Date('2024-01-01').toISOString();
    const endDate = new Date('2024-01-31').toISOString();
    
    const response = await axios.get(`${BASE_URL}/api/aggregation/statement/${accountId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
      params: { startDate, endDate }
    });
    console.log('✅ Geração de extrato:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Erro na geração de extrato:', error.response?.data || error.message);
  }
}

// Função para testar resumo financeiro
async function testFinancialSummary() {
  try {
    const startDate = new Date('2024-01-01').toISOString();
    const endDate = new Date('2024-01-31').toISOString();
    
    const response = await axios.get(`${BASE_URL}/api/aggregation/summary`, {
      headers: { Authorization: `Bearer ${authToken}` },
      params: { startDate, endDate }
    });
    console.log('✅ Resumo financeiro:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Erro no resumo financeiro:', error.response?.data || error.message);
  }
}

// Função para testar estatísticas
async function testStatistics(accountId) {
  try {
    const response = await axios.get(`${BASE_URL}/api/aggregation/statistics/${accountId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
      params: { period: 'month' }
    });
    console.log('✅ Estatísticas:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Erro nas estatísticas:', error.response?.data || error.message);
  }
}

// Função para testar verificação de inconsistências
async function testInconsistencies() {
  try {
    const response = await axios.get(`${BASE_URL}/api/aggregation/inconsistencies`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    console.log('✅ Verificação de inconsistências:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Erro na verificação de inconsistências:', error.response?.data || error.message);
  }
}

// Função para testar cálculo de saldo de todas as contas
async function testBalanceAll() {
  try {
    const response = await axios.get(`${BASE_URL}/api/aggregation/balance-all`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    console.log('✅ Cálculo de saldo de todas as contas:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Erro no cálculo de saldo de todas as contas:', error.response?.data || error.message);
  }
}

// Função principal para executar todos os testes
async function runTests() {
  console.log('🚀 Iniciando testes das funcionalidades de Aggregation Pipeline...\n');
  
  try {
    // Fazer login
    await login();
    
    // Obter lista de contas (você precisará de um accountId válido)
    console.log('\n📋 Para testar as funcionalidades, você precisa:');
    console.log('1. Ter uma conta criada no sistema');
    console.log('2. Ter algumas transações na conta');
    console.log('3. Substituir o accountId nos testes abaixo\n');
    
    // Exemplo de uso (substitua pelo accountId real)
    const exampleAccountId = '507f1f77bcf86cd799439011';
    
    console.log('🧪 Testando funcionalidades com accountId de exemplo...\n');
    
    // Testar cálculo de saldo
    await testBalanceCalculation(exampleAccountId);
    
    // Testar geração de extrato
    await testStatementGeneration(exampleAccountId);
    
    // Testar resumo financeiro
    await testFinancialSummary();
    
    // Testar estatísticas
    await testStatistics(exampleAccountId);
    
    // Testar verificação de inconsistências
    await testInconsistencies();
    
    // Testar cálculo de saldo de todas as contas
    await testBalanceAll();
    
    console.log('\n✅ Todos os testes foram executados!');
    console.log('\n📝 Para usar com dados reais:');
    console.log('1. Crie uma conta usando POST /api/accounts');
    console.log('2. Crie algumas transações usando POST /api/transactions');
    console.log('3. Use o accountId retornado nos testes acima');
    
  } catch (error) {
    console.error('❌ Erro durante os testes:', error.message);
  }
}

// Executar testes se o script for chamado diretamente
if (require.main === module) {
  runTests();
}

module.exports = {
  login,
  testBalanceCalculation,
  testStatementGeneration,
  testFinancialSummary,
  testStatistics,
  testInconsistencies,
  testBalanceAll
}; 