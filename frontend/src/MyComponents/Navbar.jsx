import React, { useState, useRef, useEffect } from "react";
import { FaFacebook } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";
import { UseAuth } from "../context/AuthContext.jsx";
import Notification from "./Notification.jsx"; // Make sure the path is correct
import "./Navbar.css";

const Navbar = () => {
  const { isAuthenticated, user, logout } = UseAuth();
  const [imgBroken, setImgBroken] = useState(false);
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate("/login");
  };

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link className="navbar__brand" to="/">
          <FaFacebook className="navbar__icon" />
          <span className="navbar__title">faceit</span>
        </Link>
        
        <nav className="navbar__actions">
          {!isAuthenticated ? (
            <>
              <Link className="btn btn--light" to="/login">Login</Link>
              <Link className="btn btn--primary" to="/signup">Sign Up</Link>
            </>
          ) : (
            <>
              <Link className="navbar__link" to="/">Home</Link>
              {/** Temporarily disabled - My Posts not used yet
              <button
                onClick={() => navigate('/my-posts')}
                className="navbar__link"  
              >
                My Posts
              </button>
              */}
              <Link className="navbar__link" to="/create-post">Create Post</Link>
              
              {/* Notification Component */}
              <div className="navbar__notification">
                <Notification />
              </div>

              {/* Profile Dropdown */}
              <div className="profile" ref={menuRef}>
                <button 
                  className="profile__btn" 
                  onClick={() => setOpen((v) => !v)}
                  aria-expanded={open}
                  aria-haspopup="true"
                >
                  <div className="navbar-profile">
                    {user?.profilePic && !imgBroken ? (
                      (() => {
                        const pic = user.profilePic;
                        const src = pic && pic.startsWith('http') ? pic : `http://localhost:8000/uploads/${pic}`;
                        return (
                          <img
                            src={src}
                            alt="Profile"
                            className="navbar-avatar"
                            onLoad={() => setImgBroken(false)}
                            onError={() => setImgBroken(true)}
                          />
                        );
                      })()
                    ) : null}
                    {!user?.profilePic || imgBroken ? (
                      <div className="navbar-avatar-fallback">
                        {user?.name?.[0]?.toUpperCase() || 'U'}
                      </div>
                    ) : null}
                  </div>
                  <span className="profile__name">{user?.name || "Profile"}</span>
                </button>

                {open && (
                  <div className="dropdown">
                    <button 
                      className="dropdown__item" 
                      onClick={() => { 
                        setOpen(false); 
                        navigate("/profile"); 
                      }}
                    >
                      Profile
                    </button>
                    <button 
                      className="dropdown__item" 
                      onClick={handleLogout}
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;