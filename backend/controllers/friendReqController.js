// controllers/friendRequestController.js
const FriendRequest = require('../models/friendRequest');
const User = require('../models/userSchema');

// Send friend request
exports.sendRequest = async (req, res) => {
  try {
    const { userId } = req.params;
    const senderId = req.userId;

    // Prevent self-request
    if (userId === senderId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot send friend request to yourself' 
      });
    }

    // Check if target user exists
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    // Check if request already exists
    const existingRequest = await FriendRequest.findOne({
      $or: [
        { sender: senderId, receiver: userId },
        { sender: userId, receiver: senderId }
      ]
    });

    if (existingRequest) {
      const message = existingRequest.status === 'pending' 
        ? 'Friend request already sent'
        : 'You are already friends with this user';
      return res.status(400).json({ 
        success: false, 
        message 
      });
    }

    // Create new friend request
    const friendRequest = new FriendRequest({
      sender: senderId,
      receiver: userId,
      status: 'pending'
    });

    await friendRequest.save();

    res.json({ 
      success: true, 
      message: 'Friend request sent successfully',
      request: friendRequest
    });
  } catch (error) {
    console.error('Send request error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error sending friend request', 
      error: error.message 
    });
  }
};

// Accept friend request
exports.acceptRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const userId = req.userId;

    const request = await FriendRequest.findOne({
      _id: requestId,
      receiver: userId,
      status: 'pending'
    }).populate('sender', 'name profilePic');

    if (!request) {
      return res.status(404).json({ 
        success: false, 
        message: 'Friend request not found' 
      });
    }

    // Update request status
    request.status = 'accepted';
    await request.save();

    // Add to each other's friends lists
    await User.findByIdAndUpdate(request.sender, {
      $addToSet: { 
        friends: request.receiver,
        following: request.receiver 
      }
    });

    await User.findByIdAndUpdate(request.receiver, {
      $addToSet: { 
        friends: request.sender,
        followers: request.sender 
      }
    });

    res.json({ 
      success: true, 
      message: 'Friend request accepted',
      request 
    });
  } catch (error) {
    console.error('Accept request error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error accepting friend request', 
      error: error.message 
    });
  }
};

// Reject or Cancel friend request
exports.rejectRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const userId = req.userId;

    const request = await FriendRequest.findOneAndDelete({
      _id: requestId,
      $or: [
        { receiver: userId }, // Receiver can reject
        { sender: userId }    // Sender can cancel their own request
      ]
    });

    if (!request) {
      return res.status(404).json({ 
        success: false, 
        message: 'Friend request not found' 
      });
    }

    res.json({ 
      success: true, 
      message: 'Friend request removed' 
    });
  } catch (error) {
    console.error('Reject request error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error rejecting friend request', 
      error: error.message 
    });
  }
};

// Get pending friend requests for current user
exports.getRequests = async (req, res) => {
  try {
    const userId = req.userId;

    const requests = await FriendRequest.find({
      receiver: userId,
      status: 'pending'
    }).populate('sender', 'name profilePic email')
      .sort({ createdAt: -1 });

    res.json({ 
      success: true, 
      requests 
    });
  } catch (error) {
    console.error('Get requests error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching friend requests', 
      error: error.message 
    });
  }
};

// Get friend status between current user and target user
exports.getFriendStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.userId;

    if (userId === currentUserId) {
      return res.json({ 
        success: true, 
        status: 'self' 
      });
    }

    const existingRequest = await FriendRequest.findOne({
      $or: [
        { sender: currentUserId, receiver: userId },
        { sender: userId, receiver: currentUserId }
      ]
    });

    let status = 'none';
    if (existingRequest) {
      if (existingRequest.status === 'pending') {
        status = existingRequest.sender.toString() === currentUserId.toString() 
          ? 'request_sent' 
          : 'request_received';
      } else if (existingRequest.status === 'accepted') {
        status = 'friends';
      }
    }

    res.json({ 
      success: true, 
      status,
      request: existingRequest 
    });
  } catch (error) {
    console.error('Get friend status error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error checking friend status', 
      error: error.message 
    });
  }
};

// Remove friend (Unfriend)
exports.removeFriend = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.userId;

    // Remove the friend relationship
    const request = await FriendRequest.findOneAndDelete({
      $or: [
        { sender: currentUserId, receiver: userId, status: 'accepted' },
        { sender: userId, receiver: currentUserId, status: 'accepted' }
      ]
    });

    if (!request) {
      return res.status(404).json({ 
        success: false, 
        message: 'Friend relationship not found' 
      });
    }

    // Remove from friends lists
    await User.findByIdAndUpdate(currentUserId, {
      $pull: { 
        friends: userId,
        following: userId 
      }
    });

    await User.findByIdAndUpdate(userId, {
      $pull: { 
        friends: currentUserId,
        followers: currentUserId 
      }
    });

    res.json({ 
      success: true, 
      message: 'Friend removed successfully' 
    });
  } catch (error) {
    console.error('Remove friend error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error removing friend', 
      error: error.message 
    });
  }
};

// // controllers/friendRequestController.js
// const FriendRequest = require('../models/friendRequest');
// const User = require('../models/userSchema');

// //  Follow a user
// exports.followUser = async (req, res) => {
//   try {
//     const { userId } = req.params;
//     const senderId = req.userId; // from your authMiddleware

//     // Check if already following
//     const existingFollow = await FriendRequest.findOne({
//       sender: senderId,
//       receiver: userId,
//       status: 'accepted'
//     });

//     if (existingFollow) {
//       return res.status(400).json({ success: false, message: 'Already following this user' });
//     }

//     // Create or update the follow request
//     await FriendRequest.findOneAndUpdate(
//       { sender: senderId, receiver: userId },
//       { sender: senderId, receiver: userId, status: 'accepted' },
//       { upsert: true, new: true, setDefaultsOnInsert: true }
//     );

//     // Update both users’ follow lists
//     await User.findByIdAndUpdate(senderId, {
//       $addToSet: { following: userId }
//     });
//     await User.findByIdAndUpdate(userId, {
//       $addToSet: { followers: senderId }
//     });

//     res.json({ success: true, message: 'Successfully followed user' });
//   } catch (error) {
//     console.error('Follow error:', error);
//     res.status(500).json({ success: false, message: 'Error following user', error: error.message });
//   }
// };

// //  Unfollow a user
// exports.unfollowUser = async (req, res) => {
//   try {
//     const { userId } = req.params;
//     const senderId = req.userId;

//     // Remove the follow record
//     await FriendRequest.findOneAndDelete({
//       sender: senderId,
//       receiver: userId
//     });

//     // Update both users’ follow lists
//     await User.findByIdAndUpdate(senderId, {
//       $pull: { following: userId }
//     });
//     await User.findByIdAndUpdate(userId, {
//       $pull: { followers: senderId }
//     });

//     res.json({ success: true, message: 'Successfully unfollowed user' });
//   } catch (error) {
//     console.error('Unfollow error:', error);
//     res.status(500).json({ success: false, message: 'Error unfollowing user', error: error.message });
//   }
// };

// exports.getFollowStatus = async (req, res) => {
//   const { userId } = req.params;
//   const followerId = req.user._id;

//   const isFollowing = await FriendRequest.exists({
//     sender: followerId,
//     receiver: userId,
//     status: 'accepted'
//   });

//   res.json({ isFollowing: !!isFollowing });
// };


// // Helper function to handle errors
// const handleError = (res, error, message = 'Server error') => {
//   console.error(message, error);
//   return res.status(500).json({
//     success: false,
//     message,
//     error: process.env.NODE_ENV === 'development' ? error.message : undefined
//   });
// };

// // Send friend request
// exports.sendRequest = async (req, res) => {
//   try {
//     const { userId } = req.params;

//     // Input validation
//     if (!userId || !/^[0-9a-fA-F]{24}$/.test(userId)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Invalid user ID format'
//       });
//     }

//     if (req.userId === userId) {
//       return res.status(400).json({
//         success: false,
//         message: 'You cannot send a friend request to yourself'
//       });
//     }

//     // Check if users exist
//     const [targetUser, currentUser] = await Promise.all([
//       User.findById(userId).select('_id'),
//       User.findById(req.userId).select('_id friends')
//     ]);

//     if (!targetUser || !currentUser) {
//       return res.status(404).json({
//         success: false,
//         message: 'User not found'
//       });
//     }

//     // Check if already friends
//     if (currentUser.friends.includes(userId)) {
//       return res.status(400).json({
//         success: false,
//         message: 'You are already friends with this user'
//       });
//     }

//     const existingRequest = await FriendRequest.findOne({
//       $or: [
//         { sender: req.userId, receiver: userId },
//         { sender: userId, receiver: req.userId }
//       ]
//     });

//     if (existingRequest) {
//       return res.status(400).json({
//         success: false,
//         message: existingRequest.status === 'pending'
//           ? 'Friend request already exists'
//           : 'You are already connected with this user'
//       });
//     }

//     const friendRequest = new FriendRequest({
//       sender: req.userId,
//       receiver: userId,
//       status: 'pending'
//     });

//     await friendRequest.save();

//     // Populate sender info for the response
//     await friendRequest.populate('sender', 'name profilePic');
//     await friendRequest.populate('receiver', 'name profilePic');

//     res.status(201).json({
//       success: true,
//       message: 'Friend request sent successfully',
//       data: friendRequest
//     });

//   } catch (error) {
//     return handleError(res, error, 'Failed to send friend request');
//   }
// };

// // Accept friend request
// exports.acceptRequest = async (req, res) => {
//   try {
//     const { requestId } = req.params;

//     if (!requestId || !/^[0-9a-fA-F]{24}$/.test(requestId)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Invalid request ID format'
//       });
//     }

//     const request = await FriendRequest.findById(requestId);

//     if (!request) {
//       return res.status(404).json({
//         success: false,
//         message: 'Friend request not found'
//       });
//     }

//     if (request.receiver.toString() !== req.userId) {
//       return res.status(403).json({
//         success: false,
//         message: 'Unauthorized to accept this request'
//       });
//     }

//     if (request.status !== 'pending') {
//       return res.status(400).json({
//         success: false,
//         message: `Request has already been ${request.status}`
//       });
//     }

//     // Start a session for transaction
//     const session = await FriendRequest.startSession();
//     session.startTransaction();

//     try {
//       // Update friend request status
//       request.status = 'accepted';
//       await request.save({ session });

//       // Add to each other's friends list
//       await Promise.all([
//         User.findByIdAndUpdate(
//           request.sender,
//           { $addToSet: { friends: request.receiver } },
//           { session, new: true }
//         ),
//         User.findByIdAndUpdate(
//           request.receiver,
//           { $addToSet: { friends: request.sender } },
//           { session, new: true }
//         )
//       ]);

//       await session.commitTransaction();
//       session.endSession();

//       res.json({
//         success: true,
//         message: 'Friend request accepted',
//         data: { requestId: request._id }
//       });

//     } catch (error) {
//       await session.abortTransaction();
//       session.endSession();
//       throw error;
//     }

//   } catch (error) {
//     return handleError(res, error, 'Failed to accept friend request');
//   }
// };

// // Reject or cancel friend request
// exports.rejectRequest = async (req, res) => {
//   try {
//     const { requestId } = req.params;

//     if (!requestId || !/^[0-9a-fA-F]{24}$/.test(requestId)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Invalid request ID format'
//       });
//     }

//     const request = await FriendRequest.findById(requestId);

//     if (!request) {
//       return res.status(404).json({
//         success: false,
//         message: 'Friend request not found'
//       });
//     }

//     if (request.receiver.toString() !== req.userId && request.sender.toString() !== req.userId) {
//       return res.status(403).json({
//         success: false,
//         message: 'Unauthorized to modify this request'
//       });
//     }

//     await FriendRequest.findByIdAndDelete(requestId);

//     res.json({
//       success: true,
//       message: 'Friend request removed successfully',
//       data: { requestId }
//     });

//   } catch (error) {
//     return handleError(res, error, 'Failed to process request');
//   }
// };

// // Get friend requests
// exports.getRequests = async (req, res) => {
//   try {
//     const { type = 'received' } = req.query; // 'received' or 'sent'
//     let query = { status: 'pending' };

//     if (type === 'received') {
//       query.receiver = req.userId;
//     } else if (type === 'sent') {
//       query.sender = req.userId;
//     } else {
//       query = {
//         $or: [
//           { receiver: req.userId, status: 'pending' },
//           { sender: req.userId, status: 'pending' }
//         ]
//       };
//     }

//     const requests = await FriendRequest.find(query)
//       .populate('sender', 'name profilePic username')
//       .populate('receiver', 'name profilePic username')
//       .sort({ createdAt: -1 });

//     res.json({
//       success: true,
//       data: requests,
//       count: requests.length
//     });

//   } catch (error) {
//     return handleError(res, error, 'Failed to fetch friend requests');
//   }
// };

// // Get friend status
// exports.getFriendStatus = async (req, res) => {
//   try {
//     const { userId } = req.params;

//     // Input validation
//     if (!userId || !/^[0-9a-fA-F]{24}$/.test(userId)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Invalid user ID format'
//       });
//     }

//     if (req.userId === userId) {
//       return res.json({
//         success: true,
//         data: { status: 'self' }
//       });
//       if (friendship) {
//         if (friendship.status === 'accepted') {
//           return res.json({
//             status: 'following',  // Change from 'accepted' to 'following'
//             requestId: friendship._id
//           });
//         }
//         return res.json({
//           status: friendship.status,
//           requestId: friendship._id
//         });
//       }
//     }

//     // Check if users are already friends
//     const currentUser = await User.findById(req.userId).select('friends');
//     if (currentUser.friends.includes(userId)) {
//       return res.json({
//         success: true,
//         data: { status: 'friends' }
//       });
//     }

//     const request = await FriendRequest.findOne({
//       $or: [
//         { sender: req.userId, receiver: userId },
//         { sender: userId, receiver: req.userId }
//       ]
//     });

//     if (!request) {
//       return res.json({
//         success: true,
//         data: { status: 'not_friends' }
//       });
//     }

//     const response = {
//       status: request.status === 'accepted'
//         ? 'friends'
//         : request.sender.toString() === req.userId
//           ? 'request_sent'
//           : 'request_received',
//       requestId: request._id
//     };

//     if (response.status === 'request_received') {
//       response.sender = request.sender;
//     }

//     res.json({
//       success: true,
//       data: response
//     });

//   } catch (error) {
//     return handleError(res, error, 'Failed to get friend status');
//   }
// };