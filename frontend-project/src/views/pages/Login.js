import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../../controllers/authController";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    if (!email || !password) return;
    loginUser(email, password)
      .then((res) => {
        localStorage.setItem("token", res.token);
        localStorage.setItem("user", JSON.stringify(res.user));
        navigate("/dashboard");
      })
      .catch((err) => { console.error(err); });
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-page p-4">
      <div className="card w-full max-w-md mx-4 shadow-lg">
        <div className="text-center mb-6">
          <h1 className="text-xl sm:text-2xl font-bold text-content mb-1">SMS</h1>
          <p className="text-muted text-sm">Stock Management System</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-6">
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input type="email" value={email} placeholder="Enter your email" className="input-field" onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input type="password" value={password} placeholder="Enter your password" className="input-field" onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <div className="text-center">
            <button type="submit" className="btn px-10">Login</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;
