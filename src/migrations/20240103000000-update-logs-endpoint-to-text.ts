import { QueryInterface, DataTypes } from 'sequelize';

export const up = async (queryInterface: QueryInterface): Promise<void> => {
  // Change endpoint column from VARCHAR(255) to TEXT to support longer URLs with query parameters
  await queryInterface.changeColumn('logs', 'endpoint', {
    type: DataTypes.TEXT,
    allowNull: false
  });
};

export const down = async (queryInterface: QueryInterface): Promise<void> => {
  // Rollback: change back to VARCHAR(255)
  await queryInterface.changeColumn('logs', 'endpoint', {
    type: DataTypes.STRING(255),
    allowNull: false
  });
};

