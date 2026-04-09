const express = require("express");
const router = express.Router();
const User = require("../services/User");
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const AuthLog = require("../models/AuthLog");
const otpStore = {};
// 🔐 Generate device token
const generateDeviceToken = () =>
  crypto.randomBytes(32).toString("hex");
// ✅ Azure Email Service
const { sendEmail } = require("../services/graphEmailService");

// 🌐 GET CLIENT IP
const getClientIP = (req) => {
  return (
    req.headers["x-forwarded-for"]?.split(",")[0] ||
    req.socket?.remoteAddress ||
    req.ip
  );
};

// 🌍 FRONTEND URL (GLOBAL)
const FRONTEND_URL =
  process.env.FRONTEND_URL || "http://localhost:3000";

// ==========================
// ✅ REGISTER
// ==========================
router.post("/register", async (req, res) => {
  const { name, fullName, email, password, role, companyName } = req.body;

  const finalName = (name || fullName || "").trim();

  if (!finalName) {
    return res.status(400).json({ message: "Name is required" });
  }

  try {
    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name: finalName,
      email,
      password: hashedPassword,
      role,
      companyName
    });

    await user.save();

    res.status(201).json({ message: "User created successfully" });

  } catch (err) {
    console.error("REGISTER ERROR 👉", err);
    res.status(500).json({ error: err.message });
  }
});

// ==========================
// ✅ INVITE USER
// ==========================
router.post("/invite-user", async (req, res) => {
  const { name, fullName, email, role, companyName } = req.body;

  const finalName = (name || fullName || "").trim();

  if (!finalName) {
    return res.status(400).json({ message: "Name is required" });
  }

  try {
    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const token = crypto.randomBytes(32).toString("hex");

    const user = new User({
      name: finalName,
      email,
      password: null,
      role,
      companyName,
      isActive: false,
      inviteToken: token,
      inviteExpires: new Date(Date.now() + 2 * 60 * 60 * 1000)
    });

    await user.save();

    const link = `${FRONTEND_URL}/set-password?token=${token}`;

    await sendEmail(email, link);

    await AuthLog.create({
      email,
      event: "INVITE_USER",
      status: "SUCCESS",
      ip: getClientIP(req)
    });

    res.status(201).json({
      message: "User invited successfully",
      inviteLink: link
    });

  } catch (err) {
    console.error("INVITE ERROR 👉", err);
    res.status(500).json({ error: err.message });
  }
});

// ==========================
// ✅ SET PASSWORD
// ==========================
router.post("/set-password", async (req, res) => {
  const { token, password } = req.body;

  try {
    const user = await User.findOne({
      inviteToken: token,
      inviteExpires: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired link" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    user.password = hashedPassword;
    user.isActive = true;
    user.inviteToken = null;
    user.inviteExpires = null;

    await user.save();

    await AuthLog.create({
      userId: user._id,
      email: user.email,
      event: "PASSWORD_SET",
      status: "SUCCESS",
      ip: getClientIP(req)
    });

    res.json({ message: "Password set successfully" });

  } catch (err) {
    console.error("SET PASSWORD ERROR 👉", err);

    await AuthLog.create({
      event: "PASSWORD_SET",
      status: "FAILED",
      ip: getClientIP(req)
    });

    res.status(500).json({ error: err.message });
  }
});

// ==========================
// ✅ LOGIN (EMAIL OTP)
// ==========================
router.post("/login", async (req, res) => {
  const { email, password, trustDevice } = req.body;
  const deviceToken = req.headers["x-device-token"];

  try {
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      await AuthLog.create({
        email,
        event: "LOGIN",
        status: "FAILED",
        ip: getClientIP(req)
      });
      return res.status(404).json({ message: "User not found" });
    }

    if (!user.password) {
      return res.status(400).json({ message: "Please set password first" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      await AuthLog.create({
        userId: user._id,
        email,
        event: "LOGIN",
        status: "FAILED",
        ip: getClientIP(req)
      });

      return res.status(400).json({ message: "Invalid password" });
    }

    // ✅ CLEAN EXPIRED DEVICES
    user.trustedDevices = (user.trustedDevices || []).filter(
      (d) => d.expiresAt > new Date()
    );

    await user.save();

    // ✅ CHECK TRUSTED DEVICE (SKIP OTP)
    if (deviceToken) {
      const validDevice = user.trustedDevices.find(
        (d) => d.token === deviceToken
      );

      if (validDevice) {
        await AuthLog.create({
          userId: user._id,
          email,
          event: "LOGIN",
          status: "SUCCESS",
          ip: getClientIP(req)
        });

        return res.json({
          message: "Login successful (trusted device)",
          user
        });
      }
    }

    // 🔐 OTP FLOW
    await AuthLog.create({
      userId: user._id,
      email,
      event: "LOGIN",
      status: "SUCCESS",
      ip: getClientIP(req)
    });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresIn = 5 * 60 * 1000;

    otpStore[user._id] = {
      otp,
      expires: Date.now() + expiresIn
    };

    await sendEmail(user.email, otp, "otp");

    await AuthLog.create({
      userId: user._id,
      email,
      event: "OTP_SENT",
      otp: "***" + otp.slice(-2),
      status: "SUCCESS",
      ip: getClientIP(req)
    });

    return res.json({
      message: "OTP sent to email",
      otpRequired: true,
      userId: user._id,
      expiresIn
    });

  } catch (err) {
    console.error("LOGIN ERROR 👉", err);
    res.status(500).json({ error: err.message });
  }
});

// ==========================
// ✅ VERIFY OTP
// ==========================
router.post("/verify-email-otp", async (req, res) => {
  const deviceTokenFromClient = req.headers["x-device-token"];
const { userId, otp, trustDevice } = req.body;

  try {
    const record = otpStore[userId];

    if (!record) {
      return res.status(400).json({ message: "OTP not found" });
    }

    if (Date.now() > record.expires) {
      delete otpStore[userId];

      await AuthLog.create({
        userId,
        event: "OTP_VERIFIED",
        status: "FAILED",
        ip: getClientIP(req)
      });

      return res.status(400).json({ message: "OTP expired" });
    }

    if (record.otp !== otp) {
      await AuthLog.create({
        userId,
        event: "OTP_VERIFIED",
        status: "FAILED",
        ip: getClientIP(req)
      });

      return res.status(400).json({ message: "Invalid OTP" });
    }

    delete otpStore[userId];

    const user = await User.findById(userId);
    const userData = user.toObject();
    delete userData.password;

    await AuthLog.create({
      userId,
      event: "OTP_VERIFIED",
      status: "SUCCESS",
      ip: getClientIP(req)
    });
// ✅ Trust device for 24 hours
let newDeviceToken = deviceTokenFromClient;

if (trustDevice) {
  if (!newDeviceToken) {
    newDeviceToken = generateDeviceToken();
  }

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  user.trustedDevices = user.trustedDevices || [];

  user.trustedDevices.push({
    token: newDeviceToken,
    expiresAt
  });

  await user.save();
}
res.json({
  message: "Login successful",
  user: userData,
  deviceToken: newDeviceToken
});

  } catch (err) {
    console.error("OTP VERIFY ERROR 👉", err);
    res.status(500).json({ error: err.message });
  }
});

// ==========================
// ✅ GET USERS
// ==========================
router.get("/all-users", async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================
// ✅ DELETE USER
// ==========================
router.delete("/delete-user/:id", async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: "User deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================
// ✅ UPDATE USER
// ==========================
router.put("/update-user/:id", async (req, res) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      req.body,
      { returnDocument: "after" }
    );

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(updatedUser);

  } catch (err) {
    res.status(500).json({ message: "Update failed" });
  }
});

module.exports = router;