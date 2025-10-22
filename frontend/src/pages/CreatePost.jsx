import React, { useState } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
// import { useNavigate } from 'react-router-dom';
import { UseAuth } from '../context/AuthContext.jsx';
import './CreatePost.css';

export default function CreatePost() {
  const [content, setContent] = useState('');
  const [file, setFile] = useState(null);
  const { token } = UseAuth();
  // const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    
    const contentClean = (content || '').trim();
    if (!contentClean && !file) {
      toast.error('Provide content or select a file');
      return;
    }

    const fd = new FormData();
    fd.append('content', content.trim());
    if (file) fd.append('file', file);

    try {
      const res = await api.post('/posts', fd, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      if (res.status === 201) {
        toast.success('Post published');
        setContent('');
        setFile(null);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to publish post';
      toast.error(msg);
    }
  };



  return (
    <form className="createpost-card" onSubmit={onSubmit}  >
      <h2 className="createpost-title">Create Post</h2>
      {/* <input type="text" placeholder="Title" value={title}
        onChange={(e) => setTitle(e.target.value)} /> */}
      <textarea rows={6} placeholder="What's on your mind?"
        value={content} onChange={(e) => setContent(e.target.value)} />
      <input
        type="file"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
      />
      <button type="submit" >Publish</button>
    </form>
  );
}