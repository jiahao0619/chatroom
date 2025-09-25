import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Room = sequelize.define('Room', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      len: [1, 100],
      notEmpty: true,
    },
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  type: {
    type: DataTypes.ENUM('private', 'group'),
    allowNull: false,
    defaultValue: 'group',
  },
  avatar: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  maxMembers: {
    type: DataTypes.INTEGER,
    defaultValue: 100,
    validate: {
      min: 2,
      max: 1000,
    },
  },
  createdBy: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id',
    },
  },
}, {
  timestamps: true,
  paranoid: true,
  indexes: [
    {
      fields: ['type'],
    },
    {
      fields: ['createdBy'],
    },
    {
      fields: ['createdAt'],
    },
  ],
});

Room.prototype.toJSON = function() {
  const room = this.get();
  delete room.deletedAt;
  return room;
};

export default Room;