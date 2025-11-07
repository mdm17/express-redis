import sequelize from '../config/database';
import { createUmzug } from './umzug-config';

export const runMigrations = async (): Promise<void> => {
  const umzug = createUmzug();

  try {
    // Create sequelize_meta table if it doesn't exist
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS sequelize_meta (
        name VARCHAR(255) NOT NULL PRIMARY KEY
      )
    `);

    await umzug.up();
    console.log('Migrations completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
};

