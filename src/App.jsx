
import "./App.css";
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useNavigate,
} from "react-router-dom";

import Login from "./Login";
import Register from "./Register";
import Browse from "./Browse";
import ItemDetails from "./ItemDetails";
import SwapRequest from "./SwapRequest";
import HowItWorks from "./HowItWorks";
import About from "./About";
import Dashboard from "./Dashboard";
import Chat from "./Chat";
import AddClothing from "./AddClothing";
import Profile from "./Profile";

function Home() {
  const [clothes, setClothes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load actual clothes from MongoDB
  useEffect(() => {
    const loadHomeClothes = async () => {
      try {
        const response = await fetch("/api/clothes");

        if (!response.ok) {
          throw new Error("Unable to load clothes.");
        }

        const data = await response.json();

        const items = Array.isArray(data)
          ? data
          : data.clothes || data.items || [];

        setClothes(items.slice(0, 4));
      } catch (error) {
        console.error("Home clothes error:", error);
        setClothes([]);
      } finally {
        setLoading(false);
      }
    };

    loadHomeClothes();
  }, []);

  return (
    <div className="app">

      {/* NAVBAR */}
      <nav className="navbar">

        <div className="logo">
          Cloth <span>Swap</span>
        </div>

        <div className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/browse">Browse</Link>
          <Link to="/how-it-works">How it Works</Link>
          <Link to="/about">About</Link>
        </div>

        <div className="nav-buttons">
          <Link to="/login" className="login-btn">
            Login
          </Link>

          <Link to="/register" className="signup-btn">
            Signin
          </Link>
        </div>

      </nav>

      {/* HERO SECTION */}
      <section className="hero-section">

        <div className="hero-content">

          <p className="small-heading">
            ♻️ FASHION WITH A PURPOSE
          </p>

          <h1>
            Give your Clothes <br />
            <span>A New Life.</span>
          </h1>

          <p className="hero-text">
            Swap Clothes you no longer wear with people who will love them.
            Discover unique fashion helping reduce clothing waste.
          </p>

          <div className="hero-buttons">

            <Link to="/browse" className="primary-btn">
              Browse clothes →
            </Link>

            <Link to="/add-clothing" className="secondary-btn">
              List Your Clothes
            </Link>

          </div>

          <div className="hero-stats">

            <div>
              <strong>1,200+</strong>
              <span>Clothes Listed</span>
            </div>

            <div>
              <strong>850+</strong>
              <span>Successful Swaps</span>
            </div>

            <div>
              <strong>500+</strong>
              <span>Happy Users</span>
            </div>

          </div>

        </div>

        {/* DECORATIVE FASHION SHOWCASE */}
        <div className="hero-visual">

          <div className="fashion-orbit">

            <div className="orbit-circle"></div>

            <div className="fashion-center">
              <span>♻️</span>
              <h3>Wear Again</h3>
              <p>Love Fashion, Save Earth</p>
            </div>

            <div className="float-fashion fashion-one">
              👕
            </div>

            <div className="float-fashion fashion-two">
              👗
            </div>

            <div className="float-fashion fashion-three">
              👜
            </div>

            <div className="float-fashion fashion-four">
              👖
            </div>

            <div className="fashion-star star-one">✦</div>
            <div className="fashion-star star-two">✧</div>
            <div className="fashion-star star-three">✦</div>

            <div className="fashion-label">
              <span>🌿</span> Sustainable Fashion
            </div>

          </div>

        </div>

      </section>

      {/* LATEST CLOTHING PRODUCTS */}
      <section className="categories-section">

        <div className="section-heading">
          <p>EXPLORE</p>
          <h2>Find Something You'll Love</h2>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success" />
            <p className="text-muted mt-3">
              Loading clothes...
            </p>
          </div>
        ) : clothes.length > 0 ? (

          <div className="category-grid">

            {clothes.map((item) => {
              const itemId = item._id || item.id;
              const itemImage =
                item.image || item.imageUrl || item.photo;

              return (
                <Link
                  to={`/item-details/${itemId}`}
                  className="category-card"
                  key={itemId}
                  style={{
                    padding: 0,
                    overflow: "hidden",
                    textDecoration: "none",
                    color: "inherit",
                    cursor: "pointer",
                  }}
                >

                  {itemImage ? (
                    <img
                      src={itemImage}
                      alt={item.name || item.title}
                      style={{
                        width: "100%",
                        height: "210px",
                        objectFit: "cover",
                        display: "block",
                      }}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div
                      className="category-icon"
                      style={{
                        height: "210px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        margin: 0,
                        background: "#edf1eb",
                      }}
                    >
                      {item.emoji || "👕"}
                    </div>
                  )}

                  <div style={{ padding: "20px" }}>

                    <p
                      style={{
                        color: "#6d9076",
                        fontSize: "13px",
                        fontWeight: 700,
                        marginBottom: "8px",
                      }}
                    >
                      {item.category || "Clothing"}
                    </p>

                    <h3
                      style={{
                        fontSize: "19px",
                        marginBottom: "10px",
                      }}
                    >
                      {item.name || item.title || "Clothing Item"}
                    </h3>

                    <p
                      style={{
                        color: "#5d8067",
                        fontWeight: 700,
                        fontSize: "15px",
                        margin: 0,
                      }}
                    >
                      {item.value || "Value not set"}
                    </p>

                    <p
                      style={{
                        color: "#8a918c",
                        fontSize: "13px",
                        marginTop: "10px",
                        marginBottom: 0,
                      }}
                    >
                      View Product →
                    </p>

                  </div>

                </Link>
              );
            })}

          </div>

        ) : (
          <div className="text-center py-5">
            <h4>No clothes listed yet</h4>

            <p className="text-muted">
              Be the first to add clothes to ClothSwap!
            </p>

            <Link
              to="/add-clothing"
              className="primary-btn"
            >
              Add Your Clothes
            </Link>
          </div>
        )}

        <div className="text-center mt-4">
          <Link to="/browse" className="primary-btn">
            Explore All Clothes →
          </Link>
        </div>

      </section>

      {/* HOW IT WORKS */}
      <section className="how-section">

        <div className="section-heading">
          <p>SIMPLE & EASY</p>
          <h2>How ClothSwap Works</h2>
        </div>

        <div className="steps">

          <div className="step">
            <div className="step-number">01</div>

            <h3>List Your Clothes</h3>

            <p>
              Upload clothes you no longer wear and add their details.
            </p>
          </div>

          <div className="step">
            <div className="step-number">02</div>

            <h3>Find a Match</h3>

            <p>
              Browse clothes from people near you and find something you like.
            </p>
          </div>

          <div className="step">
            <div className="step-number">03</div>

            <h3>Swap & Enjoy</h3>

            <p>
              Send a swap request, chat with the owner and exchange your clothes.
            </p>
          </div>

        </div>

      </section>

      {/* FOOTER */}
      <footer className="footer">

        <div className="logo">
          Cloth<span>Swap</span>
        </div>

        <p>
          Exchange. Reuse. Refresh.
        </p>

      </footer>

    </div>
  );
}

// ROUTES
function App() {
  return (
    <BrowserRouter>

      <Routes>

        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/browse" element={<Browse />} />
        <Route path="/item-details/:id" element={<ItemDetails />} />
        <Route path="/swap-request" element={<SwapRequest />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/about" element={<About />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/add-clothing" element={<AddClothing />} />
        <Route path="/profile" element={<Profile />} />

      </Routes>

    </BrowserRouter>
  );
}

export default App;
