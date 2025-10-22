import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { Bell, X, UserCheck, UserX, Clock, Users, UserPlus, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import { UseAuth } from '../context/AuthContext';
import { UseSocket } from '../context/SocketContext';
import './Notification.css';

const Notification = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');
  const { user, getProfilePicUrl } = UseAuth();
  const { notificationCount, setNotificationCount, markNotificationsRead } = UseSocket();

  const fetchRequests = React.useCallback(async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const response = await api.get('/friends/requests');
      console.log('Fetched requests:', response.data);
      setRequests(response.data.requests || []);
      
      // Update notification count based on pending requests
      const pendingCount = response.data.requests?.filter(req => req.status === 'pending').length || 0;
      setNotificationCount(pendingCount);
    } catch (error) {
      console.error('Error fetching friend requests:', error);
      toast.error('Failed to load friend requests');
    } finally {
      setLoading(false);
    }
  }, [user, setNotificationCount]);

  const handleAcceptRequest = async (requestId, senderName) => {
    try {
      await api.put(`/friends/requests/${requestId}/accept`);
      
      setRequests(prev => prev.filter(request => request._id !== requestId));
      setNotificationCount(prev => Math.max(0, prev - 1));
      
      toast.success(`You are now friends with ${senderName}!`);
      
      setTimeout(fetchRequests, 500);
    } catch (error) {
      console.error('Error accepting request:', error);
      toast.error(error.response?.data?.message || 'Failed to accept request');
      fetchRequests();
    }
  };

  const handleRejectRequest = async (requestId, senderName) => {
    try {
      await api.delete(`/friends/requests/${requestId}`);
      
      setRequests(prev => prev.filter(request => request._id !== requestId));
      setNotificationCount(prev => Math.max(0, prev - 1));
      
      toast.success(`Friend request from ${senderName} rejected`);
      
      setTimeout(fetchRequests, 500);
    } catch (error) {
      console.error('Error rejecting request:', error);
      toast.error(error.response?.data?.message || 'Failed to reject request');
      fetchRequests();
    }
  };

  const handleDropdownOpen = () => {
    setIsOpen(true);
    // Mark as read when user opens notifications
    markNotificationsRead();
  };

  const getTimeAgo = (createdAt) => {
    if (!createdAt) return '';
    
    const now = new Date();
    const created = new Date(createdAt);
    const diffInSeconds = Math.floor((now - created) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    
    return created.toLocaleDateString();
  };

  const getInitials = (name) => {
    return name ? name.charAt(0).toUpperCase() : 'U';
  };

  useEffect(() => {
    if (isOpen) {
      fetchRequests();
      
      const interval = setInterval(fetchRequests, 20000);
      return () => clearInterval(interval);
    }
  }, [isOpen, user, fetchRequests]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isOpen && !event.target.closest('.notification-container')) {
        setIsOpen(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [isOpen]);

  const pendingRequests = requests.filter(req => req.status === 'pending');
  const acceptedRequests = requests.filter(req => req.status === 'accepted');

  return (
    <div className="notification-container">
      <button 
        onClick={handleDropdownOpen}
        className="notification-bell"
        aria-label="Friend requests"
        aria-expanded={isOpen}
      >
        <Bell className="notification-bell-icon" />
        {notificationCount > 0 && (
          <span className="notification-badge">
            {notificationCount > 9 ? '9+' : notificationCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="notification-dropdown">
          {/* Header */}
          <div className="notification-header">
            <div className="notification-title-section">
              <Users className="notification-header-icon" />
              <div>
                <h3 className="notification-title">Friend Requests</h3>
                <p className="notification-subtitle">
                  {pendingRequests.length} pending request{pendingRequests.length !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="notification-close"
              aria-label="Close notifications"
            >
              <X className="notification-close-icon" />
            </button>
          </div>

          {/* Tabs */}
          <div className="notification-tabs">
            <button
              className={`notification-tab ${activeTab === 'pending' ? 'active' : ''}`}
              onClick={() => setActiveTab('pending')}
            >
              <Clock className="notification-tab-icon" />
              Pending
              {pendingRequests.length > 0 && (
                <span className="notification-tab-badge">
                  {pendingRequests.length}
                </span>
              )}
            </button>
            <button
              className={`notification-tab ${activeTab === 'accepted' ? 'active' : ''}`}
              onClick={() => setActiveTab('accepted')}
            >
              <UserCheck className="notification-tab-icon" />
              Friends
            </button>
          </div>

          {/* Content */}
          <div className="notification-content">
            {loading ? (
              <div className="notification-loading">
                <div className="loading-spinner"></div>
                <p>Loading requests...</p>
              </div>
            ) : activeTab === 'pending' ? (
              pendingRequests.length === 0 ? (
                <div className="notification-empty">
                  <UserPlus className="notification-empty-icon" />
                  <h4>No pending requests</h4>
                  <p>When you receive friend requests, they'll appear here.</p>
                </div>
              ) : (
                <div className="notification-list">
                  {pendingRequests.map((request) => (
                    <div key={request._id} className="notification-item">
                      <div className="notification-item-avatar">
                        {request.sender?.profilePic ? (
                          <img
                            src={getProfilePicUrl(request.sender.profilePic)}
                            alt={request.sender.name}
                            className="notification-avatar-img"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.nextSibling.style.display = 'flex';
                            }}
                          />
                        ) : null}
                        <div className="notification-avatar-fallback">
                          {getInitials(request.sender?.name)}
                        </div>
                      </div>
                      
                      <div className="notification-item-content">
                        <div className="notification-item-info">
                          <h4 className="notification-item-name">
                            {request.sender?.name || 'Unknown User'}
                          </h4>
                          <p className="notification-item-meta">
                            Sent you a friend request
                          </p>
                          <span className="notification-item-time">
                            {getTimeAgo(request.createdAt)}
                          </span>
                        </div>
                        
                        <div className="notification-item-actions">
                          <button
                            onClick={() => handleAcceptRequest(request._id, request.sender?.name)}
                            className="notification-action-btn notification-action-accept"
                            title="Accept friend request"
                          >
                            <CheckCircle className="notification-action-icon" />
                            Accept
                          </button>
                          <button
                            onClick={() => handleRejectRequest(request._id, request.sender?.name)}
                            className="notification-action-btn notification-action-reject"
                            title="Reject friend request"
                          >
                            <XCircle className="notification-action-icon" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <div className="notification-list">
                {acceptedRequests.length === 0 ? (
                  <div className="notification-empty">
                    <Users className="notification-empty-icon" />
                    <h4>No friends yet</h4>
                    <p>Start connecting with people by sending friend requests!</p>
                  </div>
                ) : (
                  acceptedRequests.map((request) => (
                    <div key={request._id} className="notification-item friend-item">
                      <div className="notification-item-avatar">
                        {request.sender?.profilePic ? (
                          <img
                            src={getProfilePicUrl(request.sender.profilePic)}
                            alt={request.sender.name}
                            className="notification-avatar-img"
                          />
                        ) : null}
                        <div className="notification-avatar-fallback">
                          {getInitials(request.sender?.name)}
                        </div>
                      </div>
                      
                      <div className="notification-item-content">
                        <div className="notification-item-info">
                          <h4 className="notification-item-name">
                            {request.sender?.name || 'Unknown User'}
                          </h4>
                          <p className="notification-item-meta friend-meta">
                            <UserCheck className="friend-check-icon" />
                            Friends
                          </p>
                          <span className="notification-item-time">
                            Since {request.updatedAt ? new Date(request.updatedAt).toLocaleDateString() : 'recently'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="notification-footer">
            <button 
              onClick={fetchRequests}
              className="notification-refresh-btn"
              disabled={loading}
            >
              Refresh
            </button>
            <span className="notification-count">
              {pendingRequests.length} request{pendingRequests.length !== 1 ? 's' : ''} pending
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notification;