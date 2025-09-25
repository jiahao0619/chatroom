import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_here';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your_refresh_secret_here';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '24h';
const JWT_REFRESH_EXPIRE = process.env.JWT_REFRESH_EXPIRE || '7d';

export const generateTokens = (payload) => {
  const tokenPayload = {
    id: payload.id,
    email: payload.email,
    username: payload.username,
  };

  const token = jwt.sign(tokenPayload, JWT_SECRET, {
    expiresIn: JWT_EXPIRE,
    issuer: 'chatroom-app',
    audience: 'chatroom-users',
  });

  const refreshPayload = {
    id: payload.id,
    tokenId: uuidv4(),
  };

  const refreshToken = jwt.sign(refreshPayload, JWT_REFRESH_SECRET, {
    expiresIn: JWT_REFRESH_EXPIRE,
    issuer: 'chatroom-app',
    audience: 'chatroom-users',
  });

  return {
    token,
    refreshToken,
    tokenExpires: new Date(Date.now() + parseTimeToMs(JWT_EXPIRE)),
    refreshTokenExpires: new Date(Date.now() + parseTimeToMs(JWT_REFRESH_EXPIRE)),
  };
};

export const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error('Invalid token');
  }
};

export const verifyRefreshToken = (refreshToken) => {
  try {
    return jwt.verify(refreshToken, JWT_REFRESH_SECRET);
  } catch (error) {
    throw new Error('Invalid refresh token');
  }
};

export const decodeToken = (token) => {
  return jwt.decode(token);
};

const parseTimeToMs = (timeStr) => {
  const units = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
    w: 7 * 24 * 60 * 60 * 1000,
  };

  const match = timeStr.match(/^(\d+)([smhdw])$/);
  if (!match) {
    throw new Error('Invalid time format');
  }

  const [, amount, unit] = match;
  return parseInt(amount) * units[unit];
};

export default {
  generateTokens,
  verifyToken,
  verifyRefreshToken,
  decodeToken,
};