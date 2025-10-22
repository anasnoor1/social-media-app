import React, { useState, useEffect } from "react";
import api from "../utils/api";
import { toast } from "react-hot-toast";
import { UseAuth } from "../context/AuthContext";
import "./friendButton.css";

const FriendButton = ({ userId, onStatusChange }) => {
  const { user: currentUser } = UseAuth();
  const [status, setStatus] = useState('none'); // 'none', 'request_sent', 'request_received', 'friends'
  const [isLoading, setIsLoading] = useState(false);
  const [requestId, setRequestId] = useState(null);

  // Fetch friend status
  useEffect(() => {
    const fetchFriendStatus = async () => {
      if (!currentUser || currentUser._id === userId) return;
      try {
        const res = await api.get(`/friends/${userId}/status`);
        setStatus(res.data.status);
        setRequestId(res.data.request?._id || null);
      } catch (err) {
        console.error("Error fetching friend status:", err);
      }
    };
    fetchFriendStatus();
  }, [userId, currentUser]);

  const handleSendRequest = async () => {
    if (isLoading || !currentUser) return;
    
    setIsLoading(true);
    try {
      await api.post(`/friends/${userId}/request`);
      setStatus('request_sent');
      toast.success("Friend request sent");
      if (onStatusChange) onStatusChange('request_sent');
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send friend request");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelRequest = async () => {
    if (isLoading || !requestId) return;
    
    setIsLoading(true);
    try {
      await api.delete(`/friends/requests/${requestId}`);
      setStatus('none');
      setRequestId(null);
      toast.success("Friend request cancelled");
      if (onStatusChange) onStatusChange('none');
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel request");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnfriend = async () => {
    if (isLoading || !currentUser) return;
    
    setIsLoading(true);
    try {
      await api.delete(`/friends/${userId}/unfriend`);
      setStatus('none');
      toast.success("Friend removed");
      if (onStatusChange) onStatusChange('none');
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to remove friend");
    } finally {
      setIsLoading(false);
    }
  };

  // Don't show button for your own profile
  if (!currentUser || currentUser._id === userId) return null;

  const getButtonConfig = () => {
    switch (status) {
      case 'none':
        return {
          text: 'Add Friend',
          className: 'btn-primary',
          onClick: handleSendRequest
        };
      case 'request_sent':
        return {
          text: 'Cancel Request',
          className: 'btn-outline-secondary',
          onClick: handleCancelRequest
        };
      case 'request_received':
        return {
          text: 'Respond to Request',
          className: 'btn-outline-primary',
          onClick: () => {/* You can handle this differently */}
        };
      case 'friends':
        return {
          text: 'Friends',
          className: 'btn-success',
          onClick: handleUnfriend
        };
      default:
        return {
          text: 'Add Friend',
          className: 'btn-primary',
          onClick: handleSendRequest
        };
    }
  };

  const buttonConfig = getButtonConfig();

  return (
    <button
      className={`btn btn-sm ${buttonConfig.className}`}
      onClick={buttonConfig.onClick}
      disabled={isLoading}
    >
      {isLoading ? "Processing..." : buttonConfig.text}
    </button>
  );
};

export default FriendButton;