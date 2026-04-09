const mongoose = require("mongoose");

const authLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  email: String,

  event: {
    type: String,
    enum: [
      "LOGIN",
      "OTP_SENT",
      "OTP_VERIFIED",
      "INVITE_USER",
      "PASSWORD_SET"
    ]
  },

  otp: String,

  status: {
    type: String,
    enum: ["SUCCESS", "FAILED"]
  },

  ip: String, // ✅ ONLY ONE FIELD

  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("AuthLog", authLogSchema);