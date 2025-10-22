const express = require("express");
const path = require("path");
const app = express();
const userRoutes = require("./routes/userRoutes.js");
const postRoutes = require("./routes/postRoutes.js");
const friendReqRoutes = require ("./routes/friendReqRoutes.js")

// const studentRoutes = require("./routes/studentRoutes.js");
// const courseRoutes = require("./routes/courseRoutes.js");
const cors = require("cors");
// const dotenv = require("dotenv");
// const mongoose = require("mongoose");
const http = require('http');
const { initSocket } = require('./services/socket');

const PORT = 8000;

const connectDB = require("./database.js");

connectDB();
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
  next();
});
app.use(express.json());
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));

app.use('/user', userRoutes);
app.use('/posts', postRoutes);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))
app.use('/friends', friendReqRoutes);
// app.use('/student', studentRoutes);
// app.use('/course', courseRoutes);

// One-time migration: drop legacy unique index on students teacherID (if present)
// mongoose.connection.once('open', async () => {
//     try {
//         const coll = mongoose.connection.db.collection('users');
//         const indexes = await coll.indexes();
//         const teacherIdx = indexes.find(i => i.name === 'userId_1' && i.unique);
//         if (teacherIdx) {
//             await coll.dropIndex('userId_1');
//             console.log('Dropped legacy unique index: students teacherID_1');
//         }
//     } catch (e) {
//         console.warn('Index check/drop skipped:', e.message);
//     }
// });

// Create HTTP server and attach Socket.IO
const server = http.createServer(app);
initSocket(server);

server.listen(PORT,()=>{
    console.log(`server is listening at the port ${PORT}`);
});
