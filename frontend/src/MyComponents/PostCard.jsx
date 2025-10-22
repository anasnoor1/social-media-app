// src/components/PostCard.jsx
import React, { useState, useEffect } from 'react';
import { UseAuth } from '../context/AuthContext.jsx';
import api from '../utils/api';
import { toast } from 'react-hot-toast';
import './PostCard.css';
import { UseSocket } from '../context/SocketContext.jsx';
import FollowButton from './friendButton';

export default function PostCard({ post, onComment }) {
  const { user, token, updateUser } = UseAuth();
  const { socket } = UseSocket();

  const [likesCount, setLikesCount] = useState(post.likes?.length || 0);
  const [likedByMe, setLikedByMe] = useState(
    Array.isArray(post.likes) &&
      post.likes.some((like) => {
        const uid = like?.userId ? like.userId._id || like.userId : like;
        return uid === user?._id;
      })
  );
  const [likeLoading, setLikeLoading] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState(post.comments || []);
  const [newComment, setNewComment] = useState('');

  // Socket for real-time updates
  useEffect(() => {
    if (!socket || !post?._id) return;
    const postId = post._id;

    socket.emit('watchPost', postId);

    const onLikeUpdated = (payload) => {
      if (payload?.postId === postId) setLikesCount(payload.likes ?? 0);
    };

    const onCommentAdded = (payload) => {
      if (payload?.postId === postId) setComments((prev) => [...prev, payload.comment]);
    };

    socket.on('post:likeUpdated', onLikeUpdated);
    socket.on('post:commentAdded', onCommentAdded);

    return () => {
      socket.emit('unwatchPost', postId);
      socket.off('post:likeUpdated', onLikeUpdated);
      socket.off('post:commentAdded', onCommentAdded);
    };
  }, [socket, post?._id]);

  const handleLike = async () => {
    if (!token) return;
    setLikeLoading(true);
    try {
      const res = await api.post(`/posts/${post._id}/like`);
      setLikedByMe(res.data.liked);
      setLikesCount(res.data.likes);
      toast.success(res.data.liked ? 'You Liked The Post' : 'You Unliked The Post');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable To Like');
    } finally {
      setLikeLoading(false);
    }
  };

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    const text = newComment.trim();
    if (!token) return toast.error('Please login to comment');
    if (!text) return;
    if (text.length > 500) return toast.error('Comment too long (max 500 chars)');

    try {
      const res = await api.post(`/posts/${post._id}/comments`, { text });
      setComments((prev) => [...prev, res.data.comment]);
      setNewComment('');
      toast.success('Comment added');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to add comment');
    }
  };

  const getMediaUrl = (post) => post.mediaUrls?.original || post.mediaUrl || null;
  const mediaUrl = getMediaUrl(post);
  // Debug: print media URL to help diagnose display issues
  useEffect(() => {
    if (mediaUrl) console.log('Post mediaUrl:', mediaUrl, 'postId:', post._id);
  }, [mediaUrl, post._id]);

  return (
    <article className="post-card" id={`post-${post._id}`}>
      <div className="post-header">
        <div className="post-avatar">
          {post.userId?.profilePic ? (
            <img src={post.userId.profilePic} alt="Profile" className="profile-pic" />
          ) : (
            <span>{post.userId?.name?.[0]?.toUpperCase() || 'U'}</span>
          )}
        </div>

        <div className="post-meta-follow">
          <div className="post-meta">
            <p className="post-author">{post.userId?.name || 'Unknown'}</p>
            <p className="post-time">
              {post.createdAt ? new Date(post.createdAt).toLocaleString() : ''}
            </p>
          </div>

          <FollowButton
            userId={post.userId?._id}
            isInitiallyFollowing={user?.following?.includes(post.userId?._id)}
            onFollowChange={(isFollowing) => {
              // ✅ Use context's updateUser to persist follow list globally
              updateUser({
                following: isFollowing
                  ? [...(user?.following || []), post.userId?._id]
                  : user?.following?.filter((id) => id !== post.userId?._id),
              });
            }}
          />
        </div>
      </div>

      {post.content && <p className="post-content">{post.content}</p>}

      {mediaUrl &&
        (post.mediaType === 'video' ? (
          <video className="post-media" src={mediaUrl} controls />
        ) : (
          <img className="post-image" src={mediaUrl} alt={post.title || 'Post media'} />
        ))}

      <div className="post-actions">
        <button
          type="button"
          className={`action-btn action-like ${likedByMe ? 'liked' : ''}`}
          onClick={handleLike}
          disabled={likeLoading}
        >
          <span className="action-like-icon">👍</span>
          <span>Like</span>
          <span>({likesCount})</span>
        </button>

        <button
          type="button"
          className="action-btn action-comment"
          onClick={() => {
            setShowComments((v) => !v);
            onComment && onComment(post);
          }}
        >
          <span className="action-comment-icon">💬</span>
          <span>Comment</span>
        </button>
      </div>

      {showComments && (
        <div className="post-comments">
          {comments.length > 0 ? (
            <ul className="comment-list">
              {comments.map((c) => (
                <li key={c._id} className="comment-item">
                  <div className="comment-avatar">
                    {c.userId?.profilePic ? (
                      <img src={c.userId.profilePic} alt="Profile" />
                    ) : (
                      <span>{(c.userId?.name?.[0] || 'U').toUpperCase()}</span>
                    )}
                  </div>
                  <div className="comment-body">
                    <div className="comment-header">
                      <span className="comment-name">{c.userId?.name || 'User'}</span>
                      <span className="comment-time">
                        {c.createdAt ? new Date(c.createdAt).toLocaleString() : ''}
                      </span>
                    </div>
                    <div className="comment-text">{c.text}</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="comment-empty">No comments yet. Be the first to comment!</div>
          )}

          <form onSubmit={handleSubmitComment} className="comment-form">
            <input
              type="text"
              placeholder="Write a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              maxLength={500}
              className="comment-input"
            />
            <div className="comment-footer">
              <button
                type="submit"
                disabled={!newComment.trim()}
                className="btn btn--primary"
              >
                Post
              </button>
            </div>
          </form>
        </div>
      )}
    </article>
  );
}
