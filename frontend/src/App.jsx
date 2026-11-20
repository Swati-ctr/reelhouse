import { useState } from "react";
import { Routes, Route, Link, useNavigate } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Home from "./pages/Home.jsx";
import TitlePage from "./pages/TitlePage.jsx";
import Profile from "./pages/Profile.jsx";
import MyLists from "./pages/MyLists.jsx";
import ListPage from "./pages/ListPage.jsx";
import Recommendations from "./pages/Recommendations.jsx";


function Navbar({ token, setToken }) {
  const navigate = useNavigate();
  function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("username");
  setToken(null);
  navigate("/login");
}
  return (
    <nav className="nav">
      <Link to="/" className="logo">REELHOUSE</Link>
      <div className="nav-links">
         <Link to="/" className="btn">
       Home
    </Link>
        
{token ? (
  <>
    <Link to={`/users/${localStorage.getItem("username")}`} className="btn">
      My profile
    </Link>

     <Link to="/lists" className="btn">
      My Lists
    </Link>

    <Link to="/recommendations" className="btn">
     Recommendations
     </Link>

   

    <button className="btn btn-ghost" onClick={logout}>
      Logout
    </button>
  </>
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
          <Route path="/recommendations" element={<Recommendations />} /> 
            <Route path="/login" element={<Login setToken={setToken} />} />
          <Route path="/register" element={<Register setToken={setToken} />} />
          <Route path="/title/:id" element={<TitlePage token={token} />} />
           <Route path="/users/:username" element={<Profile />} />
           <Route path="/lists" element={<MyLists />} />
           <Route path="/lists/:id" element={<ListPage />} />
        </Routes>
      </div>
      <footer className="footer">
        This product uses the TMDB API but is not endorsed or certified by TMDB.
      </footer>
    </>
  );
}