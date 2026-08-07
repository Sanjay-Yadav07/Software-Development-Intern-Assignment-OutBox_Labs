import { Router } from 'express';
import { googleLogin, demoLogin, getMe } from '../controllers/authController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.post('/google', googleLogin);
router.post('/demo', demoLogin);
router.get('/me', authMiddleware, getMe);

export default router;
