import React, { useState } from "react";
import { Link } from "react-router-dom";
import { LuEye, LuEyeOff } from "react-icons/lu";

import "./SignUp.css";

import AuthLayout from "../../components/layouts/AuthLayout";
import Input from "../../components/inputs/Input";
import ProfilePhotoSelector from "../../components/Inputs/ProfilePhotoSelector";

function SignUp() {
  const [profilePic, setprofilePic] = useState(null);
  const [fullName, setfullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adminInviteToken, setAdminInviteToken] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSignUp = (e) => {
    e.preventDefault();

    if (!fullName.trim()) return setError("Please enter your name");
    if (password.length < 8) return setError("Password must be at least 8 characters");

    setError("");
    console.log({ profilePic, fullName, email, password, adminInviteToken }); // اربط الـ API هنا
  };

  return (
    <AuthLayout>
      <form className="auth-form wide" onSubmit={handleSignUp}>
        <div>
          <h3 className="auth-title">Create an Account</h3>
          <p className="auth-subtitle">Join us today by entering your details below.</p>
        </div>

        <ProfilePhotoSelector onSelect={setprofilePic} />

        <div className="auth-grid">
          <Input
            label="Full Name"
            placeholder="John"
            value={fullName}
            onChange={(e) => setfullName(e.target.value)}
            required
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="john@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            label="Password"
            type={showPassword ? "text" : "password"}
            placeholder="Min 8 Characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            rightElement={
              <button
                type="button"
                className="password-toggle"
                aria-label="Toggle password"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <LuEye /> : <LuEyeOff />}
              </button>
            }
          />
          <Input
            label="Admin Invite Token"
            placeholder="6 Digit Code"
            value={adminInviteToken}
            onChange={(e) => setAdminInviteToken(e.target.value)}
          />
        </div>

        {error && <p className="auth-error">{error}</p>}

        <button type="submit" className="auth-btn">SIGN UP</button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default SignUp;