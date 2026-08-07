import { Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { db } from '../config/db';
import { AuthRequest } from '../middlewares/authMiddleware';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const JWT_SECRET = process.env.JWT_SECRET || 'reachinbox_super_secret_jwt_key_2026';

export async function googleLogin(req: AuthRequest, res: Response) {
  try {
    const { credential, userInfo } = req.body;

    let email: string;
    let name: string | undefined;
    let picture: string | undefined;
    let googleId: string | undefined;

    if (credential) {
      // Verify Google ID Token
      try {
        const ticket = await googleClient.verifyIdToken({
          idToken: credential,
          audience: process.env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        if (!payload || !payload.email) {
          return res.status(400).json({ error: 'Invalid Google token payload' });
        }
        email = payload.email;
        name = payload.name;
        picture = payload.picture;
        googleId = payload.sub;
      } catch (tokenErr) {
        // Fallback for custom frontend token passing
        if (userInfo && userInfo.email) {
          email = userInfo.email;
          name = userInfo.name;
          picture = userInfo.picture;
          googleId = userInfo.sub || userInfo.id;
        } else {
          return res.status(400).json({ error: 'Failed to verify Google Token' });
        }
      }
    } else if (userInfo && userInfo.email) {
      email = userInfo.email;
      name = userInfo.name;
      picture = userInfo.picture;
      googleId = userInfo.sub || userInfo.id;
    } else {
      return res.status(400).json({ error: 'Google credential or userInfo required' });
    }

    // Upsert User in database
    let user = await db.user.findUnique({ where: { email } });

    if (!user) {
      user = await db.user.create({
        data: {
          email,
          name: name || email.split('@')[0],
          picture: picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`,
          googleId: googleId || null,
        },
      });
    } else {
      user = await db.user.update({
        where: { id: user.id },
        data: {
          name: name || user.name,
          picture: picture || user.picture,
          googleId: googleId || user.googleId,
        },
      });
    }

    // Issue JWT token
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    return res.json({
      message: 'Authentication successful',
      token,
      user,
    });
  } catch (error: any) {
    console.error('[Auth] Google Login error:', error.message);
    return res.status(500).json({ error: error.message || 'Authentication failed' });
  }
}

export async function demoLogin(req: AuthRequest, res: Response) {
  try {
    const demoEmail = 'sanjay.yadav@reachinbox.ai';
    const emojiAvatarUrl = 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=SanjayYadav';

    const user = await db.user.upsert({
      where: { email: demoEmail },
      update: {
        name: 'Sanjay Yadav',
        picture: emojiAvatarUrl,
      },
      create: {
        email: demoEmail,
        name: 'Sanjay Yadav',
        picture: emojiAvatarUrl,
      },
    });

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    return res.json({
      message: 'Demo Authentication successful',
      token,
      user,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
}

export async function getMe(req: AuthRequest, res: Response) {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  return res.json({ user: req.user });
}
