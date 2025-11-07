import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

interface LogAttributes {
  id: number;
  api_key: string;
  ip: string;
  endpoint: string;
  timestamp: Date;
  method: string;
  userAgent?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface LogCreationAttributes extends Optional<LogAttributes, 'id' | 'createdAt' | 'updatedAt'> {}

class Log extends Model<LogAttributes, LogCreationAttributes> implements LogAttributes {
  public id!: number;
  public api_key!: string;
  public ip!: string;
  public endpoint!: string;
  public timestamp!: Date;
  public method!: string;
  public userAgent?: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Log.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    api_key: {
      type: DataTypes.STRING,
      allowNull: false
    },
    ip: {
      type: DataTypes.STRING,
      allowNull: false
    },
    endpoint: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    timestamp: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    method: {
      type: DataTypes.STRING,
      allowNull: false
    },
    userAgent: {
      type: DataTypes.STRING,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'logs',
    timestamps: true
  }
);

export default Log;

