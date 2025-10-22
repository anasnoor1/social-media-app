// import React, { useState, useEffect } from 'react';
// import { useNavigate } from 'react-router-dom';
// import { toast } from 'react-hot-toast';
// import api from '../utils/api';
// import Modal from 'react-modal';

// Modal.setAppElement('#root');

// const MyPosts = () => {
//   const [posts, setPosts] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [isModalOpen, setIsModalOpen] = useState(false);
//   const [editingPost, setEditingPost] = useState(null);
//   const [formData, setFormData] = useState({ content: '' });
//   const navigate = useNavigate();

//   useEffect(() => {
//     fetchMyPosts();
//   }, []);

//   const fetchMyPosts = async () => {
//     try {
//       setLoading(true);
//       const { data } = await api.get('/posts/me');
//       setPosts(data.posts || []);
//     } catch (error) {
//       console.error('Error fetching posts:', error);
//       toast.error('Failed to load your posts');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleEditClick = (post) => {
//     setEditingPost(post);
//     setFormData({ content: post.content });
//     setIsModalOpen(true);
//   };

//   const handleDelete = async (postId) => {
//     if (window.confirm('Are you sure you want to delete this post?')) {
//       try {
//         await api.delete(`/posts/${postId}`);
//         setPosts(posts.filter(post => post._id !== postId));
//         toast.success('Post deleted successfully');
//       } catch (error) {
//         console.error('Error deleting post:', error);
//         toast.error('Failed to delete post');
//       }
//     }
//   };

//   const handleInputChange = (e) => {
//     const { name, value } = e.target;
//     setFormData(prev => ({
//       ...prev,
//       [name]: value
//     }));
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     if (!formData.content.trim()) {
//       toast.error('Post content cannot be empty');
//       return;
//     }

//     try {
//       const { data } = await api.put(`/posts/${editingPost._id}`, formData);
//       setPosts(posts.map(post => 
//         post._id === editingPost._id ? { ...post, ...data.updatedPost } : post
//       ));
//       setIsModalOpen(false);
//       toast.success('Post updated successfully');
//     } catch (error) {
//       console.error('Error updating post:', error);
//       toast.error('Failed to update post');
//     }
//   };

//   if (loading) {
//     return <div className="flex justify-center items-center h-64">Loading...</div>;
//   }

//   return (
//     <div className="max-w-4xl mx-auto p-4">
//       <h1 id='btn' className="text-2xl font-bold mb-6">My Posts</h1>
      
//       {posts.length === 0 ? (
//         <div className="text-center py-10">
//           <p className="text-gray-500">You haven't created any posts yet.</p>
//           <button 
//             onClick={() => navigate('/create-post')}
//             className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
//           >
//             Create Your First Post
//           </button>
//         </div>
//       ) : (
//         <div className="space-y-4">
//           {posts.map((post) => (
//             <div key={post._id} className="border rounded-lg p-4 shadow-sm">
//               <div className="flex justify-between items-start">
//                 <div>
//                   <p className="text-gray-700">{post.content}</p>
//                   <p className="text-sm text-gray-500 mt-2">
//                     {new Date(post.createdAt).toLocaleString()}
//                   </p>
//                 </div>
//                 <div className="flex space-x-2">
//                   <button
//                     onClick={() => handleEditClick(post)}
//                     className="px-3 py-1 text-sm bg-yellow-100 text-yellow-700 rounded hover:bg-yellow-200"
//                   >
//                     Edit
//                   </button>
//                   <button
//                     onClick={() => handleDelete(post._id)}
//                     className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
//                   >
//                     Delete
//                   </button>
//                 </div>
//               </div>
//             </div>
//           ))}
//         </div>
//       )}

//       {/* Edit Post Modal */}
//       <Modal
//         isOpen={isModalOpen}
//         onRequestClose={() => setIsModalOpen(false)}
//         contentLabel="Edit Post"
//         className="modal"
//         overlayClassName="overlay"
//       >
//         <div className="bg-white p-6 rounded-lg max-w-md mx-auto mt-20">
//           <h2 className="text-xl font-bold mb-4">Edit Post</h2>
//           <form onSubmit={handleSubmit}>
//             <div className="mb-4">
//               <textarea
//                 name="content"
//                 value={formData.content}
//                 onChange={handleInputChange}
//                 className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
//                 rows="4"
//                 placeholder="What's on your mind?"
//               />
//             </div>
//             <div className="flex justify-end space-x-3">
//               <button
//                 type="button"
//                 onClick={() => setIsModalOpen(false)}
//                 className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
//               >
//                 Cancel
//               </button>
//               <button
//                 type="submit"
//                 className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
//               >
//                 Update Post
//               </button>
//             </div>
//           </form>
//         </div>
//       </Modal>
//     </div>
//   );
// };

// export default MyPosts;
