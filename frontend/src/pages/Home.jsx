import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UseAuth } from '../context/AuthContext.jsx';
import api from '../utils/api';
import PostCard from '../MyComponents/PostCard.jsx';
import './Home.css';

export default function Home() {
  const { isAuthenticated, user } = UseAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.get('/posts');
        if (mounted) setPosts(Array.isArray(res.data.posts) ? res.data.posts : []);
      } catch (e) {
        if (mounted) setError(e.response?.data?.message || e.message || 'Failed to load posts');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);


    if (isAuthenticated) {
      return (
        <div className="home-container">
          <h2 className="home-greeting">
            Hello{user?.name ? `, ${user.name}` : ''}
          </h2>
          <div className="feed">
            {loading && <p>Loading posts...</p>}
            {error && <p className="feed-error">{error}</p>}
            {!loading && !error && posts.length === 0 && (
              <p>No posts yet.</p>
            )}
            {!loading && !error && posts.map((p) => (
              <PostCard key={p._id} post={p} />
            ))}
          </div>
        </div>
      );
    }
function Post({ post, userEmail }) {
    const [likedByMe, setLikedByMe] = useState(post.likes.includes(userEmail));
    const [likesCount, setLikesCount] = useState(post.likes.length);

    const handleLike = async () => {
      const res = await api.post(`/posts/${post._id}/like`, {});
      setLikedByMe(!likedByMe);
      setLikesCount(res.data.likes);
    };

    return (
      <div className="home-container">
        <div className="home-cta">
          <h1 style={{ margin: 0 }}>Welcome</h1>
          <p style={{ marginTop: 8 }}>Please <Link to="/login">log in</Link> or <Link to="/signup">sign up</Link> to start posting.</p>
        </div>
        <div className="feed" style={{ marginTop: 16 }}>
          {loading && <p>Loading posts...</p>}
          {error && <p className="feed-error">{error}</p>}
          {!loading && !error && posts.length === 0 && (
            <p>No posts yet.</p>
          )}
          {!loading && !error && posts.map((p) => {
            const authorName = p.userId?.name || 'Unknown';
            const initials = authorName.split(' ').slice(0, 2).map(s => s[0]?.toUpperCase()).join('') || 'U';
            const time = p.createdAt ? new Date(p.createdAt).toLocaleString() : '';
            return (
              <article key={p._id} className="post-card">
                <div className="post-header">
                  <div className="post-avatar" aria-hidden>{initials}</div>
                  <div className="post-meta">
                    <p className="post-author">{authorName}</p>
                    <p className="post-time">{time}</p>
                  </div>
                </div>
                {/* <h3 className="post-title">{p.title}</h3> */}
                {p.imageUrl && (
                  <img className="post-image" src={p.imageUrl} alt={p.title} />
                )}
                {p.content && <p className="post-content">{p.content}</p>}
                <div className="post-actions">
                  <button type="button" className="action-btn"  onClick={handleLike}>
                      {likedByMe ? 'Unlike' : 'Like'} ({likesCount})Like</button>
                  <button type="button" className="action-btn">Comment</button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }
}