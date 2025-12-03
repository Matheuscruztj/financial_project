#!/usr/bin/env ts-node

/**
 * Script para executar demonstração dos Design Patterns
 * 
 * Uso: npm run design-patterns-demo
 * ou: npx ts-node scripts/run-design-patterns-demo.ts
 */

import { DesignPatternsExample } from '../src/test/design-patterns-example';

async function main() {
  console.log('🎯 Design Patterns Demonstration');
  console.log('================================');
  console.log('Este script demonstra o uso dos Design Patterns implementados:');
  console.log('- Factory Pattern');
  console.log('- Strategy Pattern');
  console.log('- Observer Pattern');
  console.log('- Command Pattern');
  console.log('- Template Method Pattern');
  console.log('');
  
  try {
    await DesignPatternsExample.runAllExamples();
    console.log('\n🎉 Demonstração concluída com sucesso!');
    console.log('\n📚 Para mais detalhes, consulte:');
    console.log('- DESIGN_PATTERNS.md');
    console.log('- README.md (seção Design Patterns)');
  } catch (error) {
    console.error('\n❌ Erro durante a demonstração:', error);
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main().catch(console.error);
} 