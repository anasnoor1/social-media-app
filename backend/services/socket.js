const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const User = require('../models/userSchema'); // Import your User model

let io;

function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) return next();
      
      const payload = jwt.verify(token, 'mykey');
      socket.userId = payload.sub || payload.id || payload._id;
      
      // Fetch user details for socket
      if (socket.userId) {
        const user = await User.findById(socket.userId).select('name profilePic');
        if (user) {
          socket.userName = user.name;
          socket.userProfilePic = user.profilePic;
        }
      }
      
      next();
    } catch (e) {
      // Allow connection without auth; user-specific rooms won't be joined
      console.log('Socket auth error:', e.message);
      next();
    }
  });

  io.on('connection', (socket) => {
    console.log('User connected:', socket.userId, socket.userName);

    // Join user room for notifications if authenticated
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
      socket.join(`user_${socket.userId}`); // Join both formats for compatibility
      
      // Notify others that this user is online
      socket.broadcast.emit('user_online', socket.userId);
    }

    // Client can subscribe to a post room to receive live updates
    socket.on('watchPost', (postId) => {
      if (postId) {
        socket.join(`post:${postId}`);
        console.log(`User ${socket.userId} watching post: ${postId}`);
      }
    });

    socket.on('unwatchPost', (postId) => {
      if (postId) {
        socket.leave(`post:${postId}`);
        console.log(`User ${socket.userId} stopped watching post: ${postId}`);
      }
    });

    // Join user's personal room (alternative format)
    socket.on('join_user_room', (userId) => {
      if (userId) {
        socket.join(`user_${userId}`);
        console.log(`User ${socket.userId} joined room: user_${userId}`);
      }
    });

    // Friend request events
    socket.on('send_friend_request', async (data) => {
      const { receiverId } = data;
      console.log('Friend request sent:', { from: socket.userId, to: receiverId });
      
      // Emit to receiver
      socket.to(`user:${receiverId}`).to(`user_${receiverId}`).emit('friend_request_received', {
        senderId: socket.userId,
        senderName: socket.userName,
        senderProfilePic: socket.userProfilePic,
        timestamp: new Date()
      });

      // Also update notification count for receiver
      socket.to(`user:${receiverId}`).to(`user_${receiverId}`).emit('notification_count_updated', {
        type: 'increment'
      });
    });

    socket.on('accept_friend_request', async (data) => {
      const { requestId, senderId } = data;
      console.log('Friend request accepted:', { by: socket.userId, from: senderId });
      
      // Emit to sender
      socket.to(`user:${senderId}`).to(`user_${senderId}`).emit('friend_request_accepted', {
        requestId,
        acceptorId: socket.userId,
        acceptorName: socket.userName,
        acceptorProfilePic: socket.userProfilePic,
        timestamp: new Date()
      });
    });

    socket.on('reject_friend_request', async (data) => {
      const { requestId, senderId } = data;
      console.log('Friend request rejected:', { by: socket.userId, from: senderId });
      
      // Emit to sender
      socket.to(`user:${senderId}`).to(`user_${senderId}`).emit('friend_request_rejected', {
        requestId,
        rejectorId: socket.userId,
        rejectorName: socket.userName,
        timestamp: new Date()
      });
    });

    // Follow/unfollow events
    socket.on('follow_user', async (data) => {
      const { userId } = data;
      console.log('User followed:', { follower: socket.userId, following: userId });
      
      // Emit to the user being followed
      socket.to(`user:${userId}`).to(`user_${userId}`).emit('new_follower', {
        followerId: socket.userId,
        followerName: socket.userName,
        followerProfilePic: socket.userProfilePic,
        timestamp: new Date()
      });
    });

    socket.on('unfollow_user', async (data) => {
      const { userId } = data;
      console.log('User unfollowed:', { unfollower: socket.userId, unfollowing: userId });
      
      // Emit to the user being unfollowed
      socket.to(`user:${userId}`).to(`user_${userId}`).emit('unfollowed', {
        unfollowerId: socket.userId,
        unfollowerName: socket.userName,
        timestamp: new Date()
      });
    });

    // Post interaction events
    socket.on('like_post', async (data) => {
      const { postId, postOwnerId } = data;
      console.log('Post liked:', { userId: socket.userId, postId, postOwnerId });
      
      // Emit to post room for real-time updates
      io.to(`post:${postId}`).emit('post_liked', {
        postId,
        userId: socket.userId,
        userName: socket.userName,
        timestamp: new Date()
      });

      // Notify post owner if it's not their own like
      if (postOwnerId && postOwnerId !== socket.userId) {
        socket.to(`user:${postOwnerId}`).to(`user_${postOwnerId}`).emit('post_liked', {
          postId,
          likerId: socket.userId,
          likerName: socket.userName,
          postOwnerId,
          timestamp: new Date()
        });
      }
    });

    socket.on('comment_on_post', async (data) => {
      const { postId, postOwnerId, commentId } = data;
      console.log('Post commented:', { userId: socket.userId, postId, postOwnerId });
      
      // Emit to post room for real-time updates
      io.to(`post:${postId}`).emit('post_commented', {
        postId,
        commentId,
        userId: socket.userId,
        userName: socket.userName,
        timestamp: new Date()
      });

      // Notify post owner if it's not their own comment
      if (postOwnerId && postOwnerId !== socket.userId) {
        socket.to(`user:${postOwnerId}`).to(`user_${postOwnerId}`).emit('post_commented', {
          postId,
          commentId,
          commenterId: socket.userId,
          commenterName: socket.userName,
          postOwnerId,
          timestamp: new Date()
        });
      }
    });

    // Notification events
    socket.on('mark_notifications_read', () => {
      console.log('Notifications marked as read by:', socket.userId);
      socket.emit('notification_count_updated', { count: 0 });
    });

    socket.on('get_notification_count', () => {
      // You can implement logic to fetch actual count from database
      console.log('Notification count requested by:', socket.userId);
      // For now, emit a default count
      socket.emit('notification_count', 0);
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      console.log('User disconnected:', socket.userId, 'Reason:', reason);
      
      // Notify others that this user went offline
      if (socket.userId) {
        socket.broadcast.emit('user_offline', socket.userId);
      }
    });

    // Error handling
    socket.on('error', (error) => {
      console.error('Socket error for user', socket.userId, ':', error);
    });
  });

  return io;
}

function getIO() {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
}

// Helper function to emit events to specific users
function emitToUser(userId, event, data) {
  if (io && userId) {
    io.to(`user:${userId}`).to(`user_${userId}`).emit(event, data);
  }
}

// Helper function to emit events to post rooms
function emitToPost(postId, event, data) {
  if (io && postId) {
    io.to(`post:${postId}`).emit(event, data);
  }
}

module.exports = { initSocket, getIO, emitToUser, emitToPost };