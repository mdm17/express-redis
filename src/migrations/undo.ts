import sequelize from '../config/database';
import { createUmzug } from './umzug-config';
import dotenv from 'dotenv';

dotenv.config();

const umzug = createUmzug();

const undoMigrations = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection established.');

    const executed = await umzug.executed();
    if (executed.length === 0) {
      console.log('No migrations to undo.');
      await sequelize.close();
      process.exit(0);
    }

    console.log(`\nFound ${executed.length} executed migration(s):`);
    executed.forEach((m) => console.log(`  - ${m.name}`));

    console.log('\nUndoing last migration...');
    const undone = await umzug.down();
    
    if (undone.length > 0) {
      console.log(`\nUndone ${undone.length} migration(s):`);
      undone.forEach((m) => console.log(`  ✓ ${m.name}`));
    } else {
      console.log('No migrations were undone.');
    }

    console.log('\nMigration undo completed!');
    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('Migration undo failed:', error);
    await sequelize.close();
    process.exit(1);
  }
};

undoMigrations();

