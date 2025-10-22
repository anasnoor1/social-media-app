// const jwt = require('jsonwebtoken');
const User = require('../models/userSchema');
const bcrypt = require("bcryptjs")
const jwt = require('jsonwebtoken');
// Use environment JWT secret if available to match middleware; fallback kept for local dev
const JWT_SECRET = process.env.JWT_SECRET || 'mysecretkeybro';

const signUp = async (req, res) => {
    try {
        const data = req.body;
        if (!data.name || !data.email || !data.password || !data.dob) {
            return res.status(400).json({ status: "error", message: "Name, Email, Date of Birth and Password are required" });
        }

        const dobDate = new Date(data.dob);
        if (isNaN(dobDate.getTime())) {
            return res.status(400).json({ status: "error", message: "Invalid date of birth" });
        }
        const today = new Date();
        let age = today.getFullYear() - dobDate.getFullYear();
        const m = today.getMonth() - dobDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < dobDate.getDate())) {
            age--;
        }

        const saltRounds = 10;
        const salt = await bcrypt.genSalt(saltRounds);
        const hashedPassword = await bcrypt.hash(data.password, salt);

        const existingUser = await User.findOne({ email: data.email.toLowerCase().trim() });
        if (existingUser) {
            return res.status(409).json({ message: "User already exists" });
        }

        await User.create({
            name: data.name.trim(),
            email: data.email.toLowerCase().trim(),
            age: age,
            dob: dobDate,
            password: hashedPassword
        });
        // const newUser=new user({data.name, data.email, data.password, data.age})
        // await user.save()

        return res.status(201).json({ message: "User created successfully" });
    } catch (err) {
        console.error(err.message);
        return res.status(500).json({ message: "Server Error", error: err.message });
    }
};

const signIn = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { sub: user._id, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(200).json({
      message: 'Signed in successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        age: user.age,
        dob: user.dob,
        profilePic: user.profilePic,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server Error', error: err.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const userId = req.userId;
    const { name, email, dob, password } = req.body;
    const update = {};
    if (name) update.name = name;
    if (email) update.email = email;
    if (dob) {
      update.dob = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - update.dob.getFullYear();
      const m = today.getMonth() - update.dob.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < update.dob.getDate())) {
        age--;
      }
      update.age = age;
    }
    if (password) {
      const salt = await bcrypt.genSalt(10);
      update.password = await bcrypt.hash(password, salt);
    }
    const user = await User.findByIdAndUpdate(userId, update, { new: true });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update profile', error: err.message });
  }
};

const uploadProfilePic = async (req, res) => {
  try {
    const userId = req.userId;
    console.log('uploadProfilePic called, userId:', userId);
    console.log('headers.authorization:', !!req.headers?.authorization);
    console.log('req.file present:', !!req.file);
    console.log('req.body keys:', Object.keys(req.body || {}));

    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized: missing user identification' });
    }

    let profilePic = null;

    // Prefer a directly uploaded file (multer)
    if (req.file && req.file.filename) {
      profilePic = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    }

    // Allow clients to provide a hosted URL (e.g., Cloudinary) in case upload happened elsewhere
    if (!profilePic && req.body && req.body.profilePicUrl) {
      profilePic = req.body.profilePicUrl;
    }

    if (!profilePic) {
      return res.status(400).json({ message: 'No profile picture provided. Expected multipart file "profilePic" or body.profilePicUrl' });
    }

    const user = await User.findByIdAndUpdate(userId, { profilePic }, { new: true });
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Return the updated user so frontend can replace/merge state reliably
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: 'Failed to upload profile picture', error: err.message });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('_id name email age dob profilePic createdAt updatedAt');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch user', error: err.message });
  }
};

module.exports = { signUp, signIn, updateProfile, uploadProfilePic, getMe };
