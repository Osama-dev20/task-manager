import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { LuEye, LuEyeOff } from "react-icons/lu";

import "./SignUp.css";

import AuthLayout from "../../components/layouts/AuthLayout";
import Input from "../../components/Inputs/Input";
import ProfilePhotoSelector from "../../components/Inputs/ProfilePhotoSelector";

import api from "../../utils/axiosinstance";
import { API_PATHS } from "../../utils/apiPaths";
import { errorMessage, uploadPhoto } from "../../utils/services";
import { validateEmail } from "../../utils/helper";
import { useAuth, homeFor } from "../../context/AuthContext";
import toast from "react-hot-toast";

function SignUp() {
  const { user, establishSession } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [profilePic, setprofilePic] = useState(null);
  const [fullName, setfullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adminInviteToken, setAdminInviteToken] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSignUp = async (e) => {
    e.preventDefault();

    if (!fullName.trim()) return setError("Please enter your name");
    if (!validateEmail(email.trim())) return setError("Please enter a valid email address");
    if (profilePic && (!["image/jpeg", "image/png", "image/webp"].includes(profilePic.type) || profilePic.size > 2 * 1024 * 1024)) return setError("Choose a JPG, PNG or WEBP image up to 2 MB");
    if (password.length < 8) return setError("Password must be at least 8 characters");

    setError("");
    setBusy(true);
    try {
      const { data } = await api.post(API_PATHS.AUTH.REGISTER, {
        name: fullName.trim(), email: email.trim(), password, adminInviteToken: adminInviteToken.trim()
      });
      // Register first; the API accepts profile photos through a separate protected update.
      localStorage.setItem("token", data.token);
      if (profilePic) {
        try {
          const profileImageUrl = await uploadPhoto(profilePic);
          const updated = await api.put(API_PATHS.AUTH.UPDATE_PROFILE, { profileImageUrl });
          data.user = updated.data.user;
        } catch {
          toast.error("Account created. You can upload your photo later in Settings.");
        }
      }
      const account = establishSession(data);
      if (adminInviteToken && account.role !== "admin") toast("Account created as a member. Invite code was not accepted.");
      navigate(homeFor(account.role), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally { setBusy(false); }
  };

  if (user) return <Navigate to={homeFor(user.role)} replace />;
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

        <button type="submit" className="auth-btn" disabled={busy}>{busy ? "CREATING ACCOUNT…" : "SIGN UP"}</button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default SignUp;