import sequelize from '../config/database';
import { createUmzug } from './umzug-config';
import dotenv from 'dotenv';

dotenv.config();

const umzug = createUmzug();

const checkStatus = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection established.\n');

    // Create sequelize_meta table if it doesn't exist
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS sequelize_meta (
        name VARCHAR(255) NOT NULL PRIMARY KEY
      )
    `);

    const executed = await umzug.executed();
    const pending = await umzug.pending();

    console.log('Migration Status:');
    console.log('================');
    console.log(`Executed: ${executed.length}`);
    if (executed.length > 0) {
      executed.forEach((m) => console.log(`  ✓ ${m.name}`));
    }

    console.log(`\nPending: ${pending.length}`);
    if (pending.length > 0) {
      pending.forEach((m) => console.log(`  ⏳ ${m.name}`));
    } else {
      console.log('  (no pending migrations)');
    }

    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('Failed to check migration status:', error);
    await sequelize.close();
    process.exit(1);
  }
};

checkStatus();

