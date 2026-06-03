import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers['authorization'] || req.headers['Authorization'];
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.split(' ')[1];
  const jwtSecret = process.env.JWT_SECRET || 'super_secret_jwt_token_key_for_signing_and_verification';

  try {
    const decoded = jwt.verify(token, jwtSecret);
    
    try {
      // Attempt to retrieve user from PostgreSQL via Prisma
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true
        }
      });

      if (!user) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      req.user = user;
    } catch (dbError) {
      // Robust fallback if database connection has not been configured/started yet
      console.warn('Authentication database lookup failed, falling back to JWT payload:', dbError.message);
      req.user = {
        id: decoded.id,
        name: decoded.name || 'User Profile (DB connection pending)',
        email: decoded.email,
        dbOffline: true
      };
    }

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
};

export default authMiddleware;
