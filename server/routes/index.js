import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as auth from '../controllers/authController.js';
import * as posts from '../controllers/postController.js';
import * as folders from '../controllers/folderController.js';
import * as admin from '../controllers/adminController.js';
import { protect, adminOnly } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = Router();
const limit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, message: { message: 'Too many tries, wait a few minutes' } });

router.post('/auth/register', limit, auth.register);
router.post('/auth/login', limit, auth.login);
router.route('/auth/me').get(protect, auth.me).put(protect, auth.updateMe);

router.route('/posts').get(posts.list).post(protect, upload, posts.create);
router.route('/posts/:id').get(posts.get).put(protect, upload, posts.update).delete(protect, posts.remove);
router.get('/users/:id/folders', folders.list);
router.post('/users/:id/folders', protect, folders.create);
router.route('/folders/:id').get(folders.get).put(protect, folders.update).delete(protect, folders.remove);
router.post('/posts/:id/like', protect, posts.like);
router.post('/posts/:id/comments', protect, posts.comment);
router.delete('/posts/:id/comments/:commentId', protect, posts.removeComment);

router.get('/admin', protect, adminOnly, admin.overview);
router.put('/admin/users/:id/block', protect, adminOnly, admin.toggleBlock);
router.delete('/admin/users/:id', protect, adminOnly, admin.removeUser);

export default router;
