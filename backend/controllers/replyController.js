const Reply = require('../models/replySchema');
const Comment = require('../models/commentSchema');
const Post = require('../models/postSchema');
const { getIO } = require('../services/socket');

// GET /posts/:postId/comments/:commentId/replies
async function listReplies(req, res) {
  try {
    const { postId, commentId } = req.params;

    // Ensure comment belongs to the post
    const comment = await Comment.findOne({ _id: commentId, postId });
    if (!comment) return res.status(404).json({ message: 'Comment not found for this post' });

    const replies = await Reply.find({ commentId })
      .sort({ createdAt: 1 })
      .populate({ path: 'userId', select: 'name email profilePic' });

    return res.json({ replies });
  } catch (err) {
    console.error('listReplies error:', err);
    return res.status(500).json({ message: 'Server Error', error: err.message });
  }
}

// POST /posts/:postId/comments/:commentId/replies
async function addReply(req, res) {
  try {
    const { postId, commentId } = req.params;
    const { text = '' } = req.body;
    const cleanText = (text || '').trim();

    if (!req.userId) return res.status(401).json({ message: 'Unauthorized' });
    if (!cleanText) return res.status(400).json({ message: 'Reply text is required' });
    if (cleanText.length > 500) return res.status(400).json({ message: 'Reply too long (max 500 chars)' });

    // Validate post and comment
    const [post, comment] = await Promise.all([
      Post.findById(postId).select('userId'),
      Comment.findOne({ _id: commentId, postId }).select('userId'),
    ]);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (!comment) return res.status(404).json({ message: 'Comment not found for this post' });

    const replyDoc = await Reply.create({
      commentId,
      postId,
      userId: req.userId,
      text: cleanText,
    });

    const populated = await Reply.findById(replyDoc._id)
      .populate({ path: 'userId', select: 'name email profilePic' });

    // Emit to watchers of this post
    try {
      const io = getIO();
      io.to(`post:${postId}`).emit('post:replyAdded', {
        postId,
        commentId,
        reply: populated,
      });

      // Notify post owner (avoid self notification)
      if (String(post.userId) !== String(req.userId)) {
        io.to(`user:${post.userId}`).emit('notify', {
          type: 'reply',
          postId,
          commentId,
          fromUserId: String(req.userId),
          message: 'New reply on your post',
          at: Date.now(),
        });
      }

      // Optionally, notify the parent comment author if different from post owner and current
      if (
        comment.userId &&
        String(comment.userId) !== String(req.userId) &&
        String(comment.userId) !== String(post.userId)
      ) {
        io.to(`user:${comment.userId}`).emit('notify', {
          type: 'reply',
          postId,
          commentId,
          fromUserId: String(req.userId),
          message: 'Someone replied to your comment',
          at: Date.now(),
        });
      }
    } catch (_) {}

    return res.status(201).json({ message: 'Reply added', reply: populated });
  } catch (err) {
    console.error('addReply error:', err);
    return res.status(500).json({ message: 'Server Error', error: err.message });
  }
}

module.exports = { listReplies, addReply };
