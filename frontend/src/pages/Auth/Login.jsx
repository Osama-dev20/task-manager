import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { LuEye, LuEyeOff } from "react-icons/lu";

import AuthLayout from "../../components/layouts/AuthLayout";
import Input from "../../components/Inputs/Input";

import api from "../../utils/axiosinstance";
import { API_PATHS } from "../../utils/apiPaths";
import { errorMessage } from "../../utils/services";
import { useAuth, homeFor } from "../../context/AuthContext";
import { validateEmail } from "../../utils/helper";

const Login = () => {
  const { user, establishSession } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  
  
  const handleLogin = async (e) => {
    e.preventDefault();
  
    if (!validateEmail(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
  
    if (!password) {
      setError("Please enter your password.");
      return;
    }
  
    setError("");
  
    setBusy(true);
    try {
      const { data } = await api.post(API_PATHS.AUTH.LOGIN, { email: email.trim(), password });
      const account = establishSession(data);
      navigate(homeFor(account.role), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally { setBusy(false); }
  };
  

  if (user) return <Navigate to={homeFor(user.role)} replace />;
  return (
    <AuthLayout>
      <form className="auth-form" onSubmit={handleLogin}>
        <div>
          <h3 className="auth-title">Welcome Back</h3>
          <p className="auth-subtitle">Please enter your details to log in</p>
        </div>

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
          type={showPassword ? "text" : "password"}   // هنا اذا ضغظ على العين يتم التحويل بين النوع النص و باسورد 
          placeholder="Enter your password"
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

        {error && <p className="auth-error">{error}</p>}

        <button type="submit" className="auth-btn" disabled={busy}>{busy ? "LOGGING IN…" : "LOGIN"}</button>

        <p className="auth-switch">
          Don't have an account? <Link to="/signup">SignUp</Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default Login;