import { useState } from "react";
import { Routes, Route, Link, useNavigate } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Home from "./pages/Home.jsx";
import TitlePage from "./pages/TitlePage.jsx";

function Navbar({ token, setToken }) {
  const navigate = useNavigate();
  function logout() {
    localStorage.removeItem("token");
    setToken(null);
    navigate("/login");
  }
  return (
    <nav className="nav">
      <Link to="/" className="logo">REELHOUSE</Link>
      <div className="nav-links">
        {token ? (
          <button className="btn btn-ghost" onClick={logout}>Logout</button>
        ) : (
          <>
          <Link to="/login" className="btn">Login</Link>
          <Link to="/register" className="btn">Register</Link>
        </>
        )}
      </div>
    </nav>
  );
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  return (
    <>
      <Navbar token={token} setToken={setToken} />
      <div className="container">
        <Routes>
          <Route path="/" element={<Home token={token} />} />        
            <Route path="/login" element={<Login setToken={setToken} />} />
          <Route path="/register" element={<Register setToken={setToken} />} />
          <Route path="/title/:id" element={<TitlePage token={token} />} />
        </Routes>
      </div>
      <footer className="footer">
        This product uses the TMDB API but is not endorsed or certified by TMDB.
      </footer>
    </>
  );
}