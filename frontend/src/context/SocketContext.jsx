import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { UseAuth } from './AuthContext.jsx';
import { toast } from 'react-hot-toast';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token, user, updateUser } = UseAuth();
  const [socket, setSocket] = useState(null);
  const [notificationCount, setNotificationCount] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const tokenRef = useRef(token);
  const userRef = useRef(user);

  // Keep refs updated
  useEffect(() => {
    tokenRef.current = token;
    userRef.current = user;
  }, [token, user]);

  useEffect(() => {
    if (!token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setNotificationCount(0);
        setOnlineUsers([]);
      }
      return;
    }

    // Connect to socket
    const s = io('http://localhost:8000', {
      auth: { token },
      withCredentials: true,
      autoConnect: true,
      transports: ['websocket', 'polling']
    });

    s.on('connect', () => {
      console.log('Socket connected successfully');
      // Join user's personal room
      if (user?._id) {
        s.emit('join_user_room', user._id);
      }
    });

    s.on('connect_error', (err) => {
      console.error('Socket connection error:', err?.message);
    });

    s.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });

    // Real-time friend request notifications
    s.on('friend_request_received', (data) => {
      console.log('New friend request received:', data);
      toast.success(`${data.senderName} sent you a friend request!`);
      setNotificationCount(prev => prev + 1);
    });

    s.on('friend_request_accepted', (data) => {
      console.log('Friend request accepted:', data);
      toast.success(`${data.acceptorName} accepted your friend request!`);
      
      updateUser(prev => ({
        ...prev,
        friends: [...(prev.friends || []), data.acceptorId],
        following: [...(prev.following || []), data.acceptorId]
      }));
    });

    s.on('friend_request_rejected', (data) => {
      console.log('Friend request rejected:', data);
      toast.info(`${data.rejectorName} declined your friend request`);
    });

    // Follow/unfollow notifications
    s.on('new_follower', (data) => {
      console.log('New follower:', data);
      if (data.followerId !== userRef.current?._id) {
        toast.success(`${data.followerName} started following you!`);
      }
      
      updateUser(prev => ({
        ...prev,
        followers: [...(prev.followers || []), data.followerId]
      }));
    });

    s.on('unfollowed', (data) => {
      console.log('User unfollowed:', data);
      if (data.unfollowerId !== userRef.current?._id) {
        toast.info(`${data.unfollowerName} stopped following you`);
      }
      
      updateUser(prev => ({
        ...prev,
        followers: (prev.followers || []).filter(id => id !== data.unfollowerId)
      }));
    });

    // Online users tracking
    s.on('online_users', (users) => {
      setOnlineUsers(users);
    });

    s.on('user_online', (userId) => {
      setOnlineUsers(prev => [...new Set([...prev, userId])]);
    });

    s.on('user_offline', (userId) => {
      setOnlineUsers(prev => prev.filter(id => id !== userId));
    });

    // Post interactions
    s.on('post_liked', (data) => {
      if (data.postOwnerId === userRef.current?._id && data.likerId !== userRef.current?._id) {
        toast.success(`${data.likerName} liked your post`);
      }
    });

    s.on('post_commented', (data) => {
      if (data.postOwnerId === userRef.current?._id && data.commenterId !== userRef.current?._id) {
        toast.success(`${data.commenterName} commented on your post`);
      }
    });

    // Notification count updates
    s.on('notification_count', (count) => {
      setNotificationCount(count);
    });

    s.on('notification_count_updated', (data) => {
      if (data.count !== undefined) {
        setNotificationCount(data.count);
      } else if (data.type === 'increment') {
        setNotificationCount(prev => prev + 1);
      }
    });

    setSocket(s);

    return () => {
      s.disconnect();
      setSocket(null);
    };
  }, [token, user?._id, updateUser]);

  // Socket methods for emitting events
  const socketActions = useMemo(() => ({
    // Friend requests
    sendFriendRequest: (receiverId) => {
      if (socket) {
        socket.emit('send_friend_request', { receiverId });
      }
    },
    
    acceptFriendRequest: (requestId, senderId) => {
      if (socket) {
        socket.emit('accept_friend_request', { requestId, senderId });
      }
    },
    
    rejectFriendRequest: (requestId, senderId) => {
      if (socket) {
        socket.emit('reject_friend_request', { requestId, senderId });
      }
    },
    
    // Follow/unfollow
    followUser: (userId) => {
      if (socket) {
        socket.emit('follow_user', { userId });
      }
    },
    
    unfollowUser: (userId) => {
      if (socket) {
        socket.emit('unfollow_user', { userId });
      }
    },
    
    // Post interactions
    likePost: (postId, postOwnerId) => {
      if (socket) {
        socket.emit('like_post', { postId, postOwnerId });
      }
    },
    
    commentOnPost: (postId, postOwnerId, commentId) => {
      if (socket) {
        socket.emit('comment_on_post', { postId, postOwnerId, commentId });
      }
    },
    
    // Notifications
    markNotificationsRead: () => {
      if (socket) {
        socket.emit('mark_notifications_read');
        setNotificationCount(0);
      }
    },
    
    getNotificationCount: () => {
      if (socket) {
        socket.emit('get_notification_count');
      }
    },

    // Post watching
    watchPost: (postId) => {
      if (socket) {
        socket.emit('watchPost', postId);
      }
    },

    unwatchPost: (postId) => {
      if (socket) {
        socket.emit('unwatchPost', postId);
      }
    }
  }), [socket]);

  const value = useMemo(() => ({ 
    socket, 
    notificationCount,
    setNotificationCount,
    onlineUsers,
    ...socketActions 
  }), [socket, notificationCount, onlineUsers, socketActions]);

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export const UseSocket = () => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('UseSocket must be used within a SocketProvider');
  }
  return context;
};