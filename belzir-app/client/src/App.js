import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import SetPassword from "./pages/SetPassword";
import Login from "./components/Login";
import Dashboard from "./pages/Dashboard";
import Layout from "./components/Layout";
import UsersPage from "./pages/UsersPage";
import VerifyOTP from "./pages/VerifyOTP";

import "./App.css";

function App() {
  return (
    <Router>
      <Routes>

        {/* DEFAULT ROUTE */}
        <Route path="/" element={<Navigate to="/login" />} />
       <Route path="/verify-otp" element={<VerifyOTP />} />
        {/* PUBLIC ROUTES */}
        <Route path="/login" element={<Login />} />
        <Route path="/set-password" element={<SetPassword />} />

        {/* PROTECTED / LAYOUT */}
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/users" element={<UsersPage />} />
        </Route>

      </Routes>
    </Router>
  );
}

export default App;