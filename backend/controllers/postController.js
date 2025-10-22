const Post = require('../models/postSchema');
const Like = require('../models/likeSchema');
const Comment = require('../models/commentSchema');
const cloudinary = require('../services/cloudinary');
const streamifier = require('streamifier');
const { getIO } = require('../services/socket');

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const { promisify } = require('util');
const unlinkAsync = promisify(fs.unlink);

// const createPost = async (req, res) => {
//   try {
//     const { content } = req.body;
//     let mediaUrls = {};
//     let mediaType = null;

//     if (!req.userId) {
//       return res.status(401).json({ message: "Unauthorized: missing userId" });
//     }

//     if (req.file) {
//       const isVideo = req.file.mimetype.startsWith('video/');
//       mediaType = isVideo ? 'video' : 'image';

//       if (isVideo) {
//         // Handle video upload (original code)
//         const uploadResult = await new Promise((resolve, reject) => {
//           const stream = cloudinary.uploader.upload_stream(
//             {
//               folder: 'posts',
//               resource_type: 'video',
//             },
//             (error, result) => {
//               if (error) reject(error);
//               else resolve(result);
//             }
//           );
//           streamifier.createReadStream(req.file.buffer).pipe(stream);
//         });
//         mediaUrls.original = uploadResult.secure_url;
//       } else {
//         // Handle image upload with multiple resolutions
//         const tempPath = path.join(__dirname, '../temp');
//         if (!fs.existsSync(tempPath)) {
//           fs.mkdirSync(tempPath, { recursive: true });
//         }

//         const tempFilePath = path.join(tempPath, `${Date.now()}-${req.file.originalname}`);
//         await sharp(req.file.buffer).toFile(tempFilePath);

//         // Define sizes
//         const sizes = [
//           { name: 'thumbnail', width: 100, height: 100 },
//           { name: 'small', width: 150, height: 150 },
//           { name: 'medium', width: 200, height: 200 },
//           { name: 'large', width: 250, height: 250 }
//         ];

//         // Process each size
//         for (const size of sizes) {
//           const resizedBuffer = await sharp(tempFilePath)
//             .resize(size.width, size.height, {
//               fit: 'cover',
//               position: 'center'
//             })
//             .toBuffer();

//           const uploadResult = await new Promise((resolve, reject) => {
//             const stream = cloudinary.uploader.upload_stream(
//               {
//                 folder: `posts/${size.name}`,
//                 public_id: `${Date.now()}-${size.name}`,
//               },
//               (error, result) => {
//                 if (error) reject(error);
//                 else resolve(result);
//               }
//             );
//             stream.end(resizedBuffer);
//           });

//           mediaUrls[size.name] = uploadResult.secure_url;
//         }

//         // Clean up temp file
//         await unlinkAsync(tempFilePath);
//       }
//     }

// const newPost = new Post({
//   userId: req.userId,
//   content,
//   mediaUrls: Object.keys(mediaUrls).length > 0 ? mediaUrls : undefined,
//   mediaType,
// });
const createPost = async (req, res) => {
  try {
    const { content } = req.body;
    let mediaUrl = null;
    let mediaType = null;

    if (!req.userId) {
      return res.status(401).json({ message: "Unauthorized: missing userId" });
    }

    if (req.file) {
      const isVideo = req.file.mimetype.startsWith('video/');
      mediaType = isVideo ? 'video' : 'image';

      const uploadResult = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'posts',
            resource_type: isVideo ? 'video' : 'image',
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        streamifier.createReadStream(req.file.buffer).pipe(stream);
      });

      // Debug: log Cloudinary result and store the secure URL
      console.log('Cloudinary upload result:', { public_id: uploadResult.public_id, secure_url: uploadResult.secure_url, resource_type: uploadResult.resource_type });
      // Store into the schema's mediaUrls.original field so Mongoose persists it
      mediaUrl = uploadResult.secure_url;
    }


    const newPostPayload = {
      userId: req.userId,
      content,
      mediaType,
    };

    if (mediaUrl) {
      newPostPayload.mediaUrls = { original: mediaUrl };
    }

    const newPost = new Post(newPostPayload);

    await newPost.save();

    console.log('Post saved, id:', newPost._id, 'mediaUrls:', newPost.mediaUrls);
    res.status(201).json({
      success: true,
      message: 'Post created successfully',
      post: newPost,
    });
  } catch (err) {
    console.error('Error creating post:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to create post',
      error: err.message,
    });
  }
};


const listPosts = async (req, res) => {
  try {
    const posts = await Post.find({})
      .sort({ createdAt: -1 })
      .populate({ path: 'userId', select: 'name email profilePic' })
      .populate({
        path: 'comments',
        populate: { path: 'userId', select: 'name email profilePic' },
      })
      .populate({
        path: 'likes',
        populate: { path: 'userId', select: 'name email profilePic' },
      });
    return res.status(200).json({ posts });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server Error', error: err.message });
  }
};


const likeCount = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = String(req.userId);

    // Ensure post exists and fetch owner for notifications
    const post = await Post.findById(id).select('userId');
    if (!post) return res.status(404).json({ message: 'Post not found' });

    // Toggle Like document and sync Post.likes[] (array of Like ObjectIds)
    const existingLike = await Like.findOne({ postId: id, userId: req.userId });

    let likedNow = false;
    if (existingLike) {
      await Like.deleteOne({ _id: existingLike._id });
      await Post.updateOne({ _id: id }, { $pull: { likes: existingLike._id } });
    } else {
      const like = await Like.create({ postId: id, userId: req.userId });
      await Post.updateOne({ _id: id }, { $addToSet: { likes: like._id } });
      likedNow = true;
    }

    // Calculate using Like collection
    const likesCount = await Like.countDocuments({ postId: id });
    const liked = !!(await Like.exists({ postId: id, userId: req.userId }));

    // Emit real-time like update to all watchers of this post
    try {
      const io = getIO();
      io.to(`post:${id}`).emit('post:likeUpdated', { postId: id, likes: likesCount });
      // Notify post owner if someone liked their post (avoid self-like notification)
      if (likedNow && String(post.userId) !== userId) {
        io.to(`user:${post.userId}`).emit('notify', {
          type: 'like',
          postId: id,
          fromUserId: userId,
          message: 'Someone liked your post',
          at: Date.now(),
        });
      }
    } catch (_) { /* socket not initialized in tests */ }

    return res.json({ likes: likesCount, liked });
  } catch (err) {
    return res.status(401).json({ message: 'Unable To Like', error: err.message });
  }
};

// Add a comment to a post by the authenticated user
// Expects: req.params.id (postId), req.body.text (comment text)
const addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text = '' } = req.body;
    const cleanText = (text || '').trim();

    if (!cleanText) {
      return res.status(400).json({ message: 'Comment text is required' });
    }
    if (cleanText.length > 500) {
      return res.status(400).json({ message: 'Comment is too long (max 500 chars)' });
    }

    const post = await Post.findById(id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    // Create standalone comment and link to post
    const commentDoc = await Comment.create({ postId: id, userId: req.userId, text: cleanText });
    await Post.updateOne({ _id: id }, { $push: { comments: commentDoc._id } });

    // Populate author and return
    const populatedComment = await Comment.findById(commentDoc._id)
      .populate({ path: 'userId', select: 'name email profilePic' });

    // Real-time comment updates temporarily disabled
    try {
      const io = getIO();
      io.to(`post:${id}`).emit('post:commentAdded', { postId: id, comment: populatedComment });
      if (String(post.userId) !== String(req.userId)) {
        io.to(`user:${post.userId}`).emit('notify', {
          type: 'comment',
          postId: id,
          fromUserId: String(req.userId),
          message: 'New comment on your post',
          at: Date.now(),
        });
      }
    } catch (_) { /* ignore if socket not available */ }

    return res.status(201).json({ message: 'Comment added', comment: populatedComment });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server Error', error: err.message });
  }
};

const getRecentPostsFromDifferentUsers = async (req, res) => {
  try {
    // Get distinct user IDs from the most recent posts
    const recentUserIds = await Post.aggregate([
      { $sort: { createdAt: -1 } }, // Sort by most recent first
      {
        $group: {
          _id: "$userId",
          postId: { $first: "$_id" } // Get the most recent post ID for each user
        }
      },
      { $limit: 5 }, // Limit to 5 different users
      { $project: { _id: 0, userId: "$_id", postId: 1 } } // Reshape the output
    ]);

    // Get the full post details for each post ID
    const postIds = recentUserIds.map(item => item.postId);

    const posts = await Post.find({ _id: { $in: postIds } })
      .sort({ createdAt: -1 })
      .populate({
        path: 'userId',
        select: 'name username profilePic'
      })
      .populate({
        path: 'likes',
        populate: { path: 'userId', select: 'name username' }
      })
      .populate({
        path: 'comments',
        populate: { path: 'userId', select: 'name username profilePic' },
        options: { sort: { createdAt: -1 }, limit: 2 } // Show 2 most recent comments
      });

    res.status(200).json({
      success: true,
      count: posts.length,
      posts
    });

  } catch (err) {
    console.error('Error fetching recent posts:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent posts',
      error: err.message
    });
  }
};

// Get all posts by the current user
const getUserPosts = async (req, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const posts = await Post.find({ user: req.userId })
      .sort({ createdAt: -1 })
      .populate('user', 'name profilePic');

    res.json({ posts });
  } catch (error) {
    console.error('Error fetching user posts:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update a post
const updatePost = async (req, res) => {
  try {
    const { content } = req.body;
    const { id } = req.params;

    if (!req.userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const post = await Post.findOne({ _id: id, user: req.userId });

    if (!post) {
      return res.status(404).json({ message: 'Post not found or unauthorized' });
    }

    post.content = content || post.content;
    const updatedPost = await post.save();

    res.json({
      message: 'Post updated successfully',
      updatedPost
    });
  } catch (error) {
    console.error('Error updating post:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete a post
const deletePost = async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const post = await Post.findOneAndDelete({ _id: id, user: req.userId });

    if (!post) {
      return res.status(404).json({ message: 'Post not found or unauthorized' });
    }

    await Like.deleteMany({ post: id });
    await Comment.deleteMany({ post: id });

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Error deleting post:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  createPost,
  listPosts,
  likeCount,
  addComment,
  getRecentPostsFromDifferentUsers,
  getUserPosts,
  updatePost,
  deletePost
};