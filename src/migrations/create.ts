import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const migrationName = process.argv[2];

if (!migrationName) {
  console.error('Usage: npm run migrate:create <migration-name>');
  console.error('Example: npm run migrate:create add-user-table');
  process.exit(1);
}

const timestamp = new Date().toISOString()
  .replace(/[-:]/g, '')
  .replace(/\.\d{3}/, '')
  .replace('T', '')
  .substring(0, 14);

const migrationFileName = `${timestamp}-${migrationName}.ts`;
const migrationsDir = path.join(__dirname);
const migrationPath = path.join(migrationsDir, migrationFileName);

const migrationTemplate = `import { QueryInterface, DataTypes } from 'sequelize';

export const up = async (queryInterface: QueryInterface): Promise<void> => {
  // TODO: Implement your migration logic here
  // Example:
  // await queryInterface.createTable('table_name', {
  //   id: {
  //     type: DataTypes.INTEGER,
  //     autoIncrement: true,
  //     primaryKey: true
  //   },
  //   // ... other columns
  // });
};

export const down = async (queryInterface: QueryInterface): Promise<void> => {
  // TODO: Implement rollback logic here
  // Example:
  // await queryInterface.dropTable('table_name');
};
`;

if (!fs.existsSync(migrationsDir)) {
  fs.mkdirSync(migrationsDir, { recursive: true });
}

if (fs.existsSync(migrationPath)) {
  console.error(`Migration file already exists: ${migrationFileName}`);
  process.exit(1);
}

fs.writeFileSync(migrationPath, migrationTemplate);

console.log(`✓ Created migration: ${migrationFileName}`);
console.log(`  Path: ${migrationPath}`);

