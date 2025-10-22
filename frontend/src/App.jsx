import React from "react";
import "./App.css";
import { Routes, Route } from "react-router-dom";
import Navbar from "./MyComponents/Navbar";
import Signup from "./MyComponents/SignUp";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import PublicRoute from "./routes/PublicRoute.jsx";
import CreatePost from "./pages/CreatePost.jsx";
import Profile from "./MyComponents/Profile.jsx";
import NotFound from "./MyComponents/notfound.jsx";
// import MyPosts from "./pages/MyPosts.jsx";


function App() {
  return (
    <div className="app-root">
      <Navbar />
      <main className="page">
        <div className="page-content">
          <Routes>
            <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
            <Route path="/create-post" element={<ProtectedRoute><CreatePost /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            {/* <Route path="/my-posts" element={<ProtectedRoute><MyPosts /></ProtectedRoute>} /> */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default App;
