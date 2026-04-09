import React from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "../pages/Sidebar";
import "../styles/Layout.css";

const Layout = () => {
  const navigate = useNavigate();

  // ✅ GET USER
  const user = JSON.parse(localStorage.getItem("user"));

  // ✅ LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="layout">
      <Sidebar />

      <div className="main-content">

        {/* 🔝 TOP BAR */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px"
        }}>
          <div>
            {user && (
              <p>
                👋 Welcome, <strong>{user.name}</strong>
              </p>
            )}
          </div>

          <button onClick={handleLogout}>
            Logout
          </button>
        </div>

        {/* ✅ PAGE CONTENT */}
        <Outlet />
      </div>
    </div>
  );
};

export default Layout;