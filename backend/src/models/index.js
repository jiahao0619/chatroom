import sequelize from '../config/database.js';
import User from './User.js';
import Room from './Room.js';
import Message from './Message.js';
import RoomMember from './RoomMember.js';

User.hasMany(Room, {
  foreignKey: 'createdBy',
  as: 'createdRooms',
});

Room.belongsTo(User, {
  foreignKey: 'createdBy',
  as: 'creator',
});

User.hasMany(Message, {
  foreignKey: 'userId',
  as: 'messages',
});

Message.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

Room.hasMany(Message, {
  foreignKey: 'roomId',
  as: 'messages',
});

Message.belongsTo(Room, {
  foreignKey: 'roomId',
  as: 'room',
});

User.belongsToMany(Room, {
  through: RoomMember,
  foreignKey: 'userId',
  otherKey: 'roomId',
  as: 'rooms',
});

Room.belongsToMany(User, {
  through: RoomMember,
  foreignKey: 'roomId',
  otherKey: 'userId',
  as: 'members',
});

User.hasMany(RoomMember, {
  foreignKey: 'userId',
  as: 'roomMemberships',
});

RoomMember.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

Room.hasMany(RoomMember, {
  foreignKey: 'roomId',
  as: 'roomMemberships',
});

RoomMember.belongsTo(Room, {
  foreignKey: 'roomId',
  as: 'room',
});

Message.belongsTo(Message, {
  foreignKey: 'replyTo',
  as: 'parentMessage',
});

Message.hasMany(Message, {
  foreignKey: 'replyTo',
  as: 'replies',
});

const models = {
  User,
  Room,
  Message,
  RoomMember,
  sequelize,
};

export { User, Room, Message, RoomMember, sequelize };
export default models;