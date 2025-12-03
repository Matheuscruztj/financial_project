// Script de inicialização do MongoDB
db = db.getSiblingDB('investment-portfolio');

// Criar usuário para a aplicação
db.createUser({
  user: 'app_user',
  pwd: 'app_password',
  roles: [
    {
      role: 'readWrite',
      db: 'investment-portfolio'
    }
  ]
});

// Criar índices para otimização
db.users.createIndex({ "email": 1 }, { unique: true });
db.accounts.createIndex({ "userId": 1 });
db.transactions.createIndex({ "accountId": 1, "createdAt": -1 });
db.transactions.createIndex({ "status": 1 });
db.investments.createIndex({ "accountId": 1 });
db.scheduledtransactions.createIndex({ "scheduledDate": 1, "executed": 1 });
db.auditlogs.createIndex({ "userId": 1, "timestamp": -1 });

print('MongoDB initialized successfully'); 