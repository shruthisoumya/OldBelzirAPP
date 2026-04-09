require("dotenv").config(); // ✅ ADD THIS AT VERY TOP
const { ClientSecretCredential } = require("@azure/identity");
const { Client } = require("@microsoft/microsoft-graph-client");
require("isomorphic-fetch");

// ENV
const tenantId = process.env.AZURE_TENANT_ID;
const clientId = process.env.AZURE_CLIENT_ID;
const clientSecret = process.env.AZURE_CLIENT_SECRET;
const senderEmail = process.env.SENDER_EMAIL;

// 🔍 DEBUG LOGS
console.log("CLIENT:", clientId);
console.log("SECRET:", clientSecret ? "OK" : "MISSING");
console.log("SENDER:", senderEmail);

// AUTH
const credential = new ClientSecretCredential(
  tenantId,
  clientId,
  clientSecret
);

// GRAPH CLIENT
const client = Client.initWithMiddleware({
  authProvider: {
    getAccessToken: async () => {
      const token = await credential.getToken(
        "https://graph.microsoft.com/.default"
      );
      return token.token;
    }
  }
});

// ✅ ONLY ONE FUNCTION
const sendEmail = async (toEmail, content, type = "invite") => {
  try {
    let subject = "";
    let bodyContent = "";

    // =========================
    // 📧 INVITE EMAIL (OLD - KEEP)
    // =========================
if (type === "invite") {
  subject = "Action required - Belzir Invite";

  bodyContent = `
    <div style="margin:0;padding:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;">
      
      <!-- Header -->
      <div style="background:#0b5ea8;color:#fff;text-align:center;padding:12px;font-size:16px;">
        Action required
      </div>

      <!-- Card -->
      <div style="max-width:600px;margin:20px auto;background:#ffffff;border:1px solid #ddd;padding:30px;text-align:center;">
        
        <!-- Logo / Brand -->
        <h1 style="color:#0b5ea8;margin-bottom:10px;">Belzir</h1>

        <!-- Main Title -->
        <h2 style="font-weight:normal;">You're invited to Belzir</h2>

        <div style="margin:25px 0;">
  <a href="${content}" 
     target="_blank"
     style="
       background-color:#0b5ea8;
       color:#ffffff;
       padding:12px 25px;
       text-decoration:none;
       border-radius:5px;
       display:inline-block;
       font-weight:bold;
     ">
     Set Your Password
  </a>
</div>

        <div style="border:1px solid #0b5ea8;padding:10px;border-radius:5px;display:inline-block;color:#333;">
          Link is valid for 2 hours
        </div>

        <!-- Message -->
        <div style="text-align:left;margin-top:30px;color:#444;font-size:14px;">
          <p>Hello,</p>

          <p>
            We received a request to invite you to join your Belzir account.
          </p>

          <p>
            Click the button above to set your password and get started.
          </p>

          <p>
            If you were not expecting this invitation, you can safely ignore this email.
          </p>

          <p style="font-weight:bold;">
            Do not share this link with anyone.
          </p>

          <p style="margin-top:20px;">
            For questions or concerns, contact your administrator.
          </p>

          <p>
            Thank you,<br/>
            Belzir Team
          </p>
        </div>
      </div>
    </div>
  `;
}

    // =========================
    // 🔐 OTP EMAIL (NEW)
    // =========================
    if (type === "otp") {
  subject = "Action required: Your Belzir verification code";

  bodyContent = `
    <div style="font-family: Arial, sans-serif; background-color:#f4f4f4; padding:20px;">
      
      <div style="max-width:600px; margin:auto; background:white; border:1px solid #ddd;">
        
        <!-- HEADER -->
        <div style="background:#0b5cab; color:white; text-align:center; padding:10px; font-weight:bold;">
          Action required
        </div>

        <!-- LOGO / BRAND -->
        <div style="text-align:center; padding:20px;">
          <h1 style="color:#0b5cab; margin:0;">Belzir</h1>
        </div>

        <!-- OTP -->
        <div style="text-align:center;">
          <h2 style="margin:0;">Your Belzir code: ${content}</h2>

          <div style="
            display:inline-block;
            margin-top:10px;
            padding:8px 16px;
            border:1px solid #0b5cab;
            border-radius:6px;
            color:#0b5cab;
            font-size:14px;">
            Code is valid for 5 minutes
          </div>
        </div>

        <!-- BODY -->
        <div style="padding:20px; color:#333; font-size:14px; line-height:1.6;">
          <p>Hello,</p>

          <p>
            We received your request to sign in to your Belzir account.
          </p>

          <p>Your one-time code is:</p>

          <h2 style="letter-spacing:4px;">${content}</h2>

          <p>
            If you are not attempting to sign in to your account, it is possible 
            that someone else is using your credentials. 
            <strong>Do not forward this code to anyone.</strong>
          </p>

          <p>
            For questions or concerns, contact your administrator or support team.
          </p>

          <p>Thank you,<br/>Belzir Team</p>
        </div>

      </div>
    </div>
  `;
}

    await client.api(`/users/${senderEmail}/sendMail`).post({
      message: {
        subject,
        body: {
          contentType: "HTML",
          content: bodyContent
        },
        toRecipients: [
          {
            emailAddress: {
              address: toEmail
            }
          }
        ]
      }
    });

    console.log(`✅ ${type.toUpperCase()} Email sent`);

  } catch (err) {
    console.error("❌ Graph Email Error:", err);
    throw err;
  }
};

module.exports = { sendEmail };