import React, { useState, useEffect } from "react";
import axios from "axios";
import "../styles/login.css";
import { Mail, Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const navigate = useNavigate();

  const API_URL = process.env.REACT_APP_API_URL;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const [otp, setOtp] = useState("");
  const [showOtp, setShowOtp] = useState(false);
  const [userId, setUserId] = useState("");
const [trustDevice, setTrustDevice] = useState(false);
  const [timer, setTimer] = useState(0);

  // =========================
  // ⏱ TIMER
  // =========================
  useEffect(() => {
    let interval;

    if (showOtp && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [showOtp, timer]);

  const formatTime = (seconds) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec < 10 ? "0" : ""}${sec}`;
  };

  // =========================
  // 🔐 LOGIN
  // =========================
  const handleLogin = async () => {
    if (!email || !password) {
      setMessage("Please fill all fields");
      return;
    }

    try {
      const res = await axios.post(
  `${API_URL}/api/users/login`,
  {
    email,
    password,
    trustDevice
  },
  {
    headers: {
      "x-device-token": localStorage.getItem("deviceToken")
    }
  }
);

      if (res.data.otpRequired) {
        setShowOtp(true);
        setUserId(res.data.userId);
        setTimer(res.data.expiresIn / 1000);
        setMessage("OTP sent to your email");
        return;
      }

      if (res.data.user) {
        localStorage.setItem("user", JSON.stringify(res.data.user));
        navigate("/dashboard");
      }

    } catch (err) {
      console.error("LOGIN ERROR 👉", err);
      setMessage(err.response?.data?.message || "Login failed");
    }
  };

  // =========================
  // 🔐 VERIFY OTP
  // =========================
const handleVerifyOtp = async () => {
  if (!otp) {
    setMessage("Enter OTP");
    return;
  }

  try {
    const res = await axios.post(
      `${API_URL}/api/users/verify-email-otp`,
      {
        userId,
        otp,
        trustDevice // ✅ send checkbox value
      },
      {
        headers: {
          "x-device-token": localStorage.getItem("deviceToken")
        }
      }
    );

    // ✅ SAVE DEVICE TOKEN (VERY IMPORTANT)
    if (res.data.deviceToken) {
      localStorage.setItem("deviceToken", res.data.deviceToken);
    }

    localStorage.setItem("user", JSON.stringify(res.data.user));
    navigate("/dashboard");

  } catch (err) {
    setMessage(err.response?.data?.message || "Invalid OTP");
  }
};
  

  return (
    <div className="container">

      <div className="left">
        <div className="left-content">
          <h1>Belzir IT Support</h1>
          <p>
            Log in to submit, track, and manage your support tickets.
          </p>
        </div>
      </div>

      <div className="right">
        <div className="login-card">
          <h2>Welcome Back</h2>
          <p className="subtitle">Sign in to access your account</p>

          <label>Email Address</label>
          <div className="input-box">
            <Mail className="icon" size={18} />
            <input
              type="email"
              value={email}
              disabled={showOtp}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {!showOtp && (
            <>
              <label>Password</label>
              <div className="input-box">
                <Lock className="icon" size={18} />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div style={{ marginTop: "10px" }}>
  <input
    type="checkbox"
    checked={trustDevice}
    onChange={(e) => setTrustDevice(e.target.checked)}
  />
  <label style={{ marginLeft: "5px" }}>
    Trust this device for 24 hours
  </label>
</div>

            </>
          )}

          {showOtp && (
            <>
              <label>Enter OTP</label>
              <input
                type="text"
                maxLength="6"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                style={{ textAlign: "center", letterSpacing: "5px" }}
              />

              <p style={{ marginTop: "10px", color: timer === 0 ? "red" : "black" }}>
                ⏱ OTP expires in: {formatTime(timer)}
              </p>

              {timer === 0 && (
                <p style={{ color: "red" }}>
                  OTP expired. Please login again.
                </p>
              )}
            </>
          )}

          <button
            className="login-btn"
            onClick={showOtp ? handleVerifyOtp : handleLogin}
            disabled={showOtp && timer === 0}
          >
            {showOtp ? "Verify OTP" : "Sign In →"}
          </button>

          {message && <p className="message">{message}</p>}
        </div>
      </div>
    </div>
  );
}