import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../config/db';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    name?: string | null;
    picture?: string | null;
  };
}

const JWT_SECRET = process.env.JWT_SECRET || 'reachinbox_super_secret_jwt_key_2026';

export async function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    // Fallback: Default demo user for initial testing or quick access
    try {
      let demoUser = await db.user.findFirst({ where: { email: 'sanjay.yadav@reachinbox.ai' } });
      if (!demoUser) {
        demoUser = await db.user.create({
          data: {
            email: 'sanjay.yadav@reachinbox.ai',
            name: 'Sanjay Yadav',
            picture: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=SanjayYadav',
          },
        });
      }
      req.user = demoUser;
      return next();
    } catch (err) {
      return res.status(401).json({ error: 'Unauthorized. Token missing.' });
    }
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user = await db.user.findUnique({ where: { id: decoded.id } });

    if (!user) {
      return res.status(401).json({ error: 'Invalid user session.' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}
