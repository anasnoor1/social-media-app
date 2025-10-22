import React, { useState, useRef, useEffect } from 'react';
import { UseAuth } from '../context/AuthContext.jsx';
import api from '../utils/api';
import toast, { Toaster } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import './Profile.css';

export default function Profile() {
  const { user, token, login } = UseAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    dob: user?.dob ? user.dob.slice(0, 10) : '',
    instagram: user?.instagram || '',
    password: '',
    profilePic: user?.profilePic || ''
  });

  const [stats, setStats] = useState({
    posts: 0,
    followers: 0,
    following: 0
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef();

  // Keep form in sync when user loads/changes
  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        email: user.email || '',
        dob: user.dob ? user.dob.slice(0, 10) : '',
        instagram: user.instagram || '',
        password: '',
        profilePic: user.profilePic || ''
      });
    }
  }, [user]);

  // Fetch user statistics
  const fetchUserStats = React.useCallback(async () => {
    try {
      const response = await api.get(`/user/${user?._id}/stats`);

      console.log('Stats response:', response.data);
      
      if (response.data.success) {
        setStats({
          posts: response.data.stats.posts,
          followers: response.data.stats.followers,
          following: response.data.stats.following
        });
      } else {
        throw new Error(response.data.message || 'Failed to load statistics');
      }
    } catch (error) {
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        config: {
          url: error.config?.url,
          method: error.config?.method,
          headers: error.config?.headers
        }
      });
      toast.error(error.response?.data?.message || 'Failed to load user statistics');
    }
  }, [user?._id]);

  useEffect(() => {
    if (user?._id && token) {
      fetchUserStats();
    }
  }, [user?._id, token, fetchUserStats]);

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
  };

  const handlePicClick = () => fileInputRef.current?.click();

  const handlePicChange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('profilePic', file);
    setLoading(true);
    try {
      const res = await api.post('/user/profile-pic', fd);
      // backend now returns the updated user object
      const updatedUser = res.data.user;
      setForm(f => ({ ...f, profilePic: updatedUser.profilePic || '' }));
      // update auth state with the full user object
      login(token, updatedUser);
      toast.success('Profile picture updated!');
    } catch (err) {
      console.error('Error uploading profile picture:', err);
      setError('Failed to upload profile picture');
      toast.error('Failed to upload profile picture');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.put('/user/profile', form);
      login(token, { ...res.data.user, instagram: form.instagram });
      toast.success('Profile updated successfully!');
      setTimeout(() => navigate('/'), 800);
    } catch (err) {
      console.error('Error updating profile:', err);
      setError('Failed to update profile');
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-modal">
      <Toaster position="top-right" />
      <form className="profile-form" onSubmit={handleSubmit}>
        <div className="profile-header">
          <div className="profile-pic-section" onClick={handlePicClick}>
            <div className="profile-pic-wrapper">
              {form.profilePic ? (
                (() => {
                  const pic = form.profilePic;
                  const src = pic && pic.startsWith('http') ? pic : `http://localhost:8000/uploads/${pic}`;
                  return <img src={src} alt="Profile" className="profile-pic" />;
                })()
              ) : (
                <div className="profile-pic-placeholder">
                  {form.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
              )}
              <div className="profile-pic-overlay">
                <span>Change Photo</span>
              </div>
            </div>
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              ref={fileInputRef}
              onChange={handlePicChange}
            />
          </div>
          
          <div className="profile-stats">
            <div className="stat-item">
              <span className="stat-count">{stats.posts}</span>
              <span className="stat-label">Posts</span>
            </div>
            <div className="stat-item">
              <span className="stat-count">{stats.followers}</span>
              <span className="stat-label">Followers</span>
            </div>
            <div className="stat-item">
              <span className="stat-count">{stats.following}</span>
              <span className="stat-label">Following</span>
            </div>
          </div>
        </div>

        <div className="profile-fields">
          <div className="form-group">
            <label>Name</label>
            <input 
              name="name" 
              value={form.name} 
              onChange={handleChange} 
              placeholder="Your name" 
              required 
            />
          </div>

          <div className="form-group">
            <label>Email</label>
            <input 
              name="email" 
              value={form.email} 
              onChange={handleChange} 
              placeholder="Your email" 
              type="email" 
              required 
            />
          </div>

          <div className="form-group">
            <label>Instagram</label>
            <div className="instagram-input">
              <span className="instagram-prefix">@</span>
              <input 
                name="instagram" 
                value={form.instagram} 
                onChange={handleChange} 
                placeholder="username" 
                type="text" 
              />
            </div>
          </div>

          <div className="form-group">
            <label>Date of Birth</label>
            <input 
              name="dob" 
              value={form.dob} 
              onChange={handleChange} 
              type="date" 
              required 
            />
          </div>

          <div className="form-group">
            <label>New Password (leave blank to keep current)</label>
            <input 
              name="password" 
              value={form.password} 
              onChange={handleChange} 
              placeholder="••••••••" 
              type="password" 
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="form-actions">
            <button 
              type="submit" 
              className="btn-save"
              disabled={loading}
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
            <button 
              type="button" 
              className="btn-cancel"
              onClick={() => navigate('/')}
              disabled={loading}
            >
              Cancel
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}