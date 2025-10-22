const mongoose = require('mongoose');
 
const PostSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User'
  },
  title: {
    type: String,
    required: false,
    minlength: 3,
    maxlength: 120
  },
  content: {
    type: String,
    required: false,
    default: ''
  },
   mediaUrls: {
    original: { type: String },
    thumbnail: { type: String },
    small: { type: String },
    medium: { type: String },
    large: { type: String }
  },
  mediaType: { 
    type: String, 
    enum: ['image', 'video', null], 
    default: null },
    
  // Arrays of references to standalone documents
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Like' }],
  comments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Comment' }]
},
{ timestamps: true });
 
module.exports = mongoose.model('Post', PostSchema);