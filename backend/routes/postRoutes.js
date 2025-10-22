const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const router = express.Router();
const { 
  createPost, 
  listPosts, 
  likeCount, 
  addComment, 
  getRecentPostsFromDifferentUsers,
  getUserPosts,
  updatePost,
  deletePost
} = require('../controllers/postController');
const { listReplies, addReply } = require('../controllers/replyController');
const { authMiddleware } = require('../middlewares/middleware');


// const storage = multer.diskStorage({
//   destination: (req, file, cb) => cb(null, 'uploads/'),
//   filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
// });

// const storage = multer.memoryStorage();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }, // allow up to 50MB
  fileFilter: (req, file, cb) => {
    const ok = /^(image|video)\/(png|jpe?g|webp|gif|mp4|mov|avi|mkv)$/.test(file.mimetype);
    cb(ok ? null : new Error('Only image or video files are allowed'), ok);
  }
});

// POST / (mounted at /posts in index.js). Auth middleware can be added before upload if needed.
router.post('/', upload.single('file'), authMiddleware, createPost);
// GET / - list posts
router.get('/', listPosts);

router.post('/:id/like', authMiddleware, likeCount);
// Add a comment to a specific post (requires auth)
router.post('/:id/comments', authMiddleware, addComment);

// Replies under a comment
router.get('/:postId/comments/:commentId/replies', listReplies);
router.post('/:postId/comments/:commentId/replies', authMiddleware, addReply);
router.get('/recent/from-different-users', getRecentPostsFromDifferentUsers);

module.exports = router;