import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';

const prisma = new PrismaClient();

// In-memory fallback cache to allow preview testing if postgres is not yet connected
const mockUsers = new Map();

const getJwtSecret = () => process.env.JWT_SECRET || 'super_secret_jwt_token_key_for_signing_and_verification';

/**
 * POST /api/auth/register
 * Accepts: name, email, password
 */
export const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  try {
    // Check if user exists
    let existingUser = null;
    let usingFallback = false;

    try {
      existingUser = await prisma.user.findUnique({
        where: { email: normalizedEmail }
      });
    } catch (dbError) {
      console.warn('Prisma DB lookup failed during registration, checking in-memory preview fallback:', dbError.message);
      existingUser = mockUsers.get(normalizedEmail);
      usingFallback = true;
    }

    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    // Hash password (salt rounds: 10)
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save user
    let savedUser = null;
    try {
      savedUser = await prisma.user.create({
        data: {
          name,
          email: normalizedEmail,
          password: hashedPassword
        }
      });
    } catch (dbError) {
      console.warn('Prisma DB insert failed, using in-memory preview fallback:', dbError.message);
      usingFallback = true;
      const mockId = `mock-${Math.random().toString(36).substring(2, 11)}`;
      savedUser = {
        id: mockId,
        name,
        email: normalizedEmail,
        password: hashedPassword,
        createdAt: new Date()
      };
      mockUsers.set(normalizedEmail, savedUser);
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: savedUser.id, email: savedUser.email, name: savedUser.name },
      getJwtSecret(),
      { expiresIn: '24h' }
    );

    return res.status(201).json({
      token,
      user: {
        id: savedUser.id,
        name: savedUser.name,
        email: savedUser.email,
        createdAt: savedUser.createdAt,
        _datasource: usingFallback ? 'In-Memory Preview' : 'PostgreSQL via Prisma'
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * POST /api/auth/login
 * Accepts: email, password
 */
export const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  try {
    let user = null;
    let usingFallback = false;

    try {
      user = await prisma.user.findUnique({
        where: { email: normalizedEmail }
      });
    } catch (dbError) {
      console.warn('Prisma DB lookup failed during login, checking in-memory preview fallback:', dbError.message);
      user = mockUsers.get(normalizedEmail);
      usingFallback = true;
    }

    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      getJwtSecret(),
      { expiresIn: '24h' }
    );

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        _datasource: usingFallback ? 'In-Memory Preview' : 'PostgreSQL via Prisma'
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * GET /api/auth/me
 * Protected Route (uses authMiddleware)
 */
export const me = async (req, res) => {
  try {
    // req.user is populated by the authMiddleware with password removed
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    return res.status(200).json({ user: req.user });
  } catch (error) {
    console.error('Get profile error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
