// const express = require('express');
// const cors = require('cors')
// const router = express.Router();
// const multer = require('multer');
// const path = require('path');
// const fs = require('fs');

// const { signinMiddleware, validatePassword, emailValidation, authMiddleware } = require('../middlewares/middleware.js')
// const { signUp, signIn, updateProfile, uploadProfilePic, getMe } = require('../controllers/userController.js')
// // const signIn = require('../controllers/signInController.js')

// const storage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     const dir = path.join(__dirname, '..', 'uploads');
//     fs.mkdirSync(dir, { recursive: true });
//     cb(null, dir);
//   },
//   filename: (req, file, cb) => {
//     const ext = path.extname(file.originalname);
//     const base = path.basename(file.originalname, ext).replace(/\s+/g, '_');
//     cb(null, `${base}-${Date.now()}${ext}`);
//   }
// });
// const upload = multer({ storage });




// router.use(cors())

// // router.get(`/getUsers`, getUsers)

// router.post(`/signup`, emailValidation, validatePassword, signUp);

// router.post(`/signin`, signinMiddleware, signIn);

// router.put('/profile', authMiddleware, updateProfile);
// router.get('/me', authMiddleware, getMe);
// // router.delete(`/delete/:email`, deleteUser);
// // router.put(`/update`, updateUser);
// router.post('/profile-pic', authMiddleware, upload.single('profilePic'), uploadProfilePic);

// module.exports = router;


const express = require('express');
const cors = require('cors');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { validatePassword, emailValidation, authMiddleware } = require('../middlewares/middleware.js');
const { signUp, updateProfile, uploadProfilePic, getMe } = require('../controllers/userController.js');
const signIn  = require('../controllers/signInController.js');
const Post = require('../models/postSchema');
const User = require('../models/userSchema');

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', 'uploads');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/\s+/g, '_');
    cb(null, `${base}-${Date.now()}${ext}`);
  }
});
const upload = multer({ storage });

router.use(cors());

// ✅ Auth routes
router.post(`/signup`, emailValidation, validatePassword, signUp);
router.post(`/signin`, signIn);

// ✅ User routes
router.put('/profile', authMiddleware, updateProfile);
router.get('/me', authMiddleware, getMe);
router.post('/profile-pic', authMiddleware, upload.single('profilePic'), uploadProfilePic);

// ✅ Stats route
router.get('/:userId/stats', authMiddleware, async (req, res) => {
  try {
    const userId = req.params.userId;
    console.log('Fetching stats for user ID:', userId);
    const [postCount, user] = await Promise.all([
      Post.countDocuments({ user: userId }),
      User.findById(userId).select('followers following')
    ]);
    res.json({
      success: true,
      stats: {
        posts: postCount,
        followers: user?.followers?.length || 0,
        following: user?.following?.length || 0
      }
    });
  } catch (error) {
    console.error('Error in getUserStats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user statistics'
    });
  }
});

module.exports = router;
