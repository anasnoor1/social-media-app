const mongoose = require('mongoose');
const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    minlength: 3,
    maxlength: 50
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  age: {
    type: Number,
    required: true
  },
  dob: {
    type: Date,
    required: true
  },
  password: {
    type: String,
    required: true,
    minlength: 8
  },
  profilePic: { 
    type: String, default: '' },
  createdAt: {
    type: Date,
    default: Date.now
  },
    instagram: {
    type: String,
    default: ''
  },
  following: [{
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  }],
  followers: [{
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  }],
  friends: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  }],
  updatedAt: {
    type: Date,
    default: Date.now
  },

friends: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
});

UserSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('User', UserSchema);