import { Umzug } from 'umzug';
import path from 'path';
import fs from 'fs';
import sequelize from '../config/database';

/**
 * Create Umzug instance with consistent configuration
 * This ensures all migration scripts use the same approach
 */
export const createUmzug = (): Umzug => {
  // Find all migration files manually
  const migrationDir = __dirname;
  // In production/build, use .js files; in development, use .ts files
  // Check if running from dist folder (build output)
  const isBuild = __dirname.includes('dist') || __filename.includes('dist');
  const isProduction = process.env.NODE_ENV === 'production' || isBuild;
  const fileExtension = isProduction ? '.js' : '.ts';
  const migrationFiles = fs.readdirSync(migrationDir)
    .filter(file => {
      // Only include migration files with correct extension, exclude .d.ts files
      return /^[0-9].*\.(ts|js)$/.test(file) && 
             file.endsWith(fileExtension) && 
             !file.endsWith('.d.ts');
    })
    .sort();

  // Get QueryInterface once
  const queryInterface = sequelize.getQueryInterface();

  // Build migration entries explicitly
  const migrationEntries = migrationFiles.map((file) => {
    const filePath = path.join(migrationDir, file);
    const name = file; // Use full filename as name
    
    return {
      name,
      up: async () => {
        // Clear cache to ensure fresh load
        try {
          const resolved = require.resolve(filePath);
          delete require.cache[resolved];
        } catch (e) {
          // Ignore cache errors
        }
        const migration = require(filePath);
        if (!migration.up) {
          throw new Error(`Migration ${name} must export 'up' function`);
        }
        // Pass queryInterface directly to migration function
        await migration.up(queryInterface);
      },
      down: async () => {
        // Clear cache to ensure fresh load
        try {
          const resolved = require.resolve(filePath);
          delete require.cache[resolved];
        } catch (e) {
          // Ignore cache errors
        }
        const migration = require(filePath);
        if (!migration.down) {
          throw new Error(`Migration ${name} must export 'down' function`);
        }
        // Pass queryInterface directly to migration function
        await migration.down(queryInterface);
      }
    };
  });

  return new Umzug({
    migrations: migrationEntries,
    storage: {
      async executed() {
        const [results] = await sequelize.query(
          "SELECT name FROM sequelize_meta ORDER BY name"
        );
        return (results as { name: string }[]).map((r: { name: string }) => r.name);
      },
      async logMigration({ name }) {
        await sequelize.query(
          "INSERT INTO sequelize_meta (name) VALUES (:name)",
          { replacements: { name } }
        );
      },
      async unlogMigration({ name }) {
        await sequelize.query(
          "DELETE FROM sequelize_meta WHERE name = :name",
          { replacements: { name } }
        );
      }
    },
    logger: console
  });
};

