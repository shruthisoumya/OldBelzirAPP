const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      default: null,
      select: false // 🔐 hidden by default
    },

    role: {
      type: String,
      default: "User"
    },
    

    isActive: {
      type: Boolean,
      default: false
    },

    inviteToken: String,
    inviteExpires: Date,

    // 🔐 MFA FIELDS
    mfaEnabled: {
      type: Boolean,
      default: false
    },
    mfaSecret: {
      type: String
    },
    trustedDevices: [
  {
    token: String,
    expiresAt: Date
  }
]
    
  },
  { timestamps: true } // ✅ correct position
);

module.exports = mongoose.model("User", UserSchema);