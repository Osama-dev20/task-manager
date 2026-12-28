import { useState } from "react";
import { Link } from "react-router-dom";
import { LuEye, LuEyeOff } from "react-icons/lu";

import AuthLayout from "../../components/layouts/AuthLayout";
import Input from "../../components/inputs/Input";

import { validateEmail } from "../../utils/helper";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  
  
  const handleLogin = (e) => {
    e.preventDefault();
  
    if (!validateEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
  
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
  
    setError("");
  
    console.log({ email, password });
  
    // API هنا
  };
  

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

        {error && <p className="auth-error">{error}</p>}

        <button type="submit" className="auth-btn">LOGIN</button>

        <p className="auth-switch">
          Don't have an account? <Link to="/signup">SignUp</Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default Login;