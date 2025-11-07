import sequelize from '../config/database';
import { createUmzug } from './umzug-config';
import dotenv from 'dotenv';

dotenv.config();

const umzug = createUmzug();

const runMigrations = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection established.');

    // Create sequelize_meta table if it doesn't exist
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS sequelize_meta (
        name VARCHAR(255) NOT NULL PRIMARY KEY
      )
    `);

    console.log('\nRunning migrations...');
    
    // Check executed migrations first
    const executedMigrations = await umzug.executed();
    console.log(`Already executed: ${executedMigrations.length} migration(s)`);
    if (executedMigrations.length > 0) {
      executedMigrations.forEach((m) => console.log(`  ✓ ${m.name}`));
    }
    
    // Check pending migrations
    const pending = await umzug.pending();
    if (pending.length === 0) {
      console.log('\nNo pending migrations.');
    } else {
      console.log(`\nFound ${pending.length} pending migration(s):`);
      pending.forEach((m) => console.log(`  ⏳ ${m.name}`));
      
      console.log('\nExecuting pending migrations...');
      const executed = await umzug.up();
      console.log(`\n✓ Executed ${executed.length} migration(s):`);
      executed.forEach((m) => console.log(`  ✓ ${m.name}`));
    }

    console.log('\nMigrations completed successfully!');
    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    if (error instanceof Error) {
      console.error('Error details:', error.message);
      console.error('Stack:', error.stack);
    }
    await sequelize.close();
    process.exit(1);
  }
};

runMigrations();

