import sequelize from '../config/database';
import dotenv from 'dotenv';

dotenv.config();

const resetMigration = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection established.');

    // Check if sequelize_meta table exists
    const [results] = await sequelize.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'sequelize_meta'
      );
    `);
    
    const tableExists = (results as { exists: boolean }[])[0]?.exists;
    
    if (!tableExists) {
      console.log('sequelize_meta table does not exist. Nothing to reset.');
      await sequelize.close();
      process.exit(0);
    }

    // Show current migration records
    const [migrations] = await sequelize.query(
      "SELECT name FROM sequelize_meta ORDER BY name"
    );
    
    console.log(`\nFound ${(migrations as { name: string }[]).length} migration record(s) in sequelize_meta:`);
    (migrations as { name: string }[]).forEach((m) => {
      console.log(`  - ${m.name}`);
    });

    // Ask for confirmation (in real scenario, you'd use readline)
    console.log('\n⚠️  WARNING: This will delete all migration records from sequelize_meta table.');
    console.log('This will allow migrations to be re-run, but may cause issues if tables already exist.');
    console.log('\nTo proceed, run with --confirm flag: npm run migrate:reset --confirm');
    
    if (process.argv.includes('--confirm')) {
      await sequelize.query("DELETE FROM sequelize_meta");
      console.log('\n✓ Migration records cleared!');
      console.log('You can now run migrations again with: npm run migrate');
    } else {
      console.log('\nReset cancelled. No changes made.');
    }

    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('Reset failed:', error);
    if (error instanceof Error) {
      console.error('Error details:', error.message);
    }
    await sequelize.close();
    process.exit(1);
  }
};

resetMigration();

