
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "./Dashboard.css";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const readArray = (key) => {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

const getImageUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;
};

const getResponseArray = (data, key) => {
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.[key]) ? data[key] : [];
};

function Dashboard() {
  const routeLocation = useLocation();

  const [clothingItems, setClothingItems] = useState([]);
  const [swapRequests, setSwapRequests] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [wishlist, setWishlist] = useState([]);

  const [profile, setProfile] = useState({
    name: "ClothSwap User",
    email: "",
  });

  const [userKey, setUserKey] = useState("");

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const loggedInUser = JSON.parse(
          localStorage.getItem("clothswapUser") || "null"
        );

        if (!loggedInUser) {
          setClothingItems([]);
          setSwapRequests([]);
          setIncomingRequests([]);
          setWishlist([]);
          setProfile({
            name: "ClothSwap User",
            email: "",
          });
          setUserKey("");
          return;
        }

        const accountKey = String(
          loggedInUser.id || loggedInUser.email || ""
        ).toLowerCase();

        if (!accountKey) return;

        setUserKey(accountKey);

        const savedProfile = JSON.parse(
          localStorage.getItem(`clothswapProfile_${accountKey}`) || "null"
        );

        const currentProfile = savedProfile || loggedInUser;

        setProfile({
          name: currentProfile.name || "ClothSwap User",
          email: currentProfile.email || loggedInUser.email || "",
        });

        setWishlist(
          readArray(`clothswapWishlist_${accountKey}`)
        );

        if (!loggedInUser.id) {
          throw new Error("Your account ID is missing. Please login again.");
        }

        const userId = encodeURIComponent(String(loggedInUser.id));

        const [clothesResponse, sentResponse, receivedResponse] =
          await Promise.all([
            fetch(`${API_URL}/api/clothes/user/${userId}`),
            fetch(`${API_URL}/api/swap-requests/sent/${userId}`),
            fetch(`${API_URL}/api/swap-requests/received/${userId}`),
          ]);

        if (
          !clothesResponse.ok ||
          !sentResponse.ok ||
          !receivedResponse.ok
        ) {
          throw new Error("Could not load dashboard data from server.");
        }

        const clothesData = await clothesResponse.json();
        const sentData = await sentResponse.json();
        const receivedData = await receivedResponse.json();

        const formattedClothes = getResponseArray(
          clothesData,
          "clothes"
        ).map((item) => ({
          ...item,
          id: String(item._id || item.id),
          name: item.name || item.title || "Untitled Clothing",
          title: item.title || item.name || "Untitled Clothing",
        }));

        const formattedSentRequests = getResponseArray(
          sentData,
          "requests"
        ).map((request) => ({
          ...request,
          id: String(request._id || request.id),
          receiverName: request.ownerName || "ClothSwap Member",
          requestedItem: request.requestedItem || {},
          offeredItem: request.offeredItem || {},
        }));

        const formattedIncomingRequests = getResponseArray(
          receivedData,
          "requests"
        ).map((request) => ({
          ...request,
          id: String(request._id || request.id),
          fromUser: request.requesterName || "ClothSwap Member",
          fromUserId: request.requesterId,
          fromUserEmail: request.requesterEmail,
          senderUserKey: request.requesterKey,
          requestedItem:
            request.requestedItem?.name || "Clothing item",
          requestedItemId: request.requestedItem?.id,
          offeredItem:
            request.offeredItem?.name || "Clothing item",
          offeredItemId: request.offeredItem?.id,
        }));

        setClothingItems(formattedClothes);
        setSwapRequests(formattedSentRequests);
        setIncomingRequests(formattedIncomingRequests);

      } catch (error) {
        console.error("Could not load dashboard data:", error);

        const loggedInUser = JSON.parse(
          localStorage.getItem("clothswapUser") || "null"
        );

        if (loggedInUser) {
          const accountKey = String(
            loggedInUser.id || loggedInUser.email || ""
          ).toLowerCase();

          setClothingItems(
            readArray(`clothswapItems_${accountKey}`)
          );

          setSwapRequests(
            readArray(`clothswapRequests_${accountKey}`)
          );

          setIncomingRequests(
            readArray(`clothswapIncomingRequests_${accountKey}`)
          );

          setWishlist(
            readArray(`clothswapWishlist_${accountKey}`)
          );
        }
      }
    };

    loadDashboardData();
  }, [routeLocation.pathname]);

  const removeFromWishlist = (itemId) => {
    if (!userKey) return;

    const updatedWishlist = wishlist.filter(
      (item) => String(item.id) !== String(itemId)
    );

    setWishlist(updatedWishlist);

    localStorage.setItem(
      `clothswapWishlist_${userKey}`,
      JSON.stringify(updatedWishlist)
    );
  };

  const handleIncomingRequest = async (requestId, newStatus) => {
    const loggedInUser = JSON.parse(
      localStorage.getItem("clothswapUser") || "null"
    );

    if (!loggedInUser?.id) {
      alert("Please login again.");
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/swap-requests/${encodeURIComponent(requestId)}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: newStatus,
            ownerId: String(loggedInUser.id),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Could not update swap request."
        );
      }

      setIncomingRequests((previousRequests) =>
        previousRequests.map((request) =>
          String(request.id) === String(requestId)
            ? { ...request, status: newStatus }
            : request
        )
      );

      setSwapRequests((previousRequests) =>
        previousRequests.map((request) =>
          String(request.id) === String(requestId)
            ? { ...request, status: newStatus }
            : request
        )
      );

      alert(
        newStatus === "Accepted"
          ? "Swap request accepted! You can now chat."
          : "Swap request rejected."
      );

    } catch (error) {
      console.error("Request status update error:", error);
      alert(error.message || "Something went wrong.");
    }
  };

  return (
    <div className="cs-dashboard">
      <aside className="cs-sidebar">
        <Link to="/" className="cs-logo">
          <span className="cs-logo-icon">♻</span>
          Cloth<span>Swap</span>
        </Link>

        <p className="cs-menu-label">MENU</p>

        <nav className="cs-navigation">
          <Link to="/dashboard" className="cs-nav-link active">
            <span>⌂</span> Dashboard
          </Link>

          <Link to="/browse" className="cs-nav-link">
            <span>⌕</span> Browse Clothes
          </Link>

          <Link to="/add-clothing" className="cs-nav-link">
            <span>＋</span> Add Clothing
          </Link>

          <Link to="/swap-request" className="cs-nav-link">
            <span>⇄</span> Swap Requests
          </Link>

          <Link to="/chat" className="cs-nav-link">
            <span>✉</span> Messages
          </Link>

          <Link to="/profile" className="cs-nav-link">
            <span>👤</span> My Profile
          </Link>

          <Link to="/how-it-works" className="cs-nav-link">
            <span>ⓘ</span> How it Works
          </Link>
        </nav>

        <div className="cs-sidebar-bottom">
          <div className="cs-help-card">
            <span className="cs-help-icon">🌿</span>
            <h6>Swap more, waste less!</h6>
            <p>Give your clothes a second life.</p>
            <Link to="/how-it-works">Learn how →</Link>
          </div>

          <Link to="/" className="cs-nav-link cs-home-link">
            <span>↩</span> Back to Home
          </Link>
        </div>
      </aside>

      <main className="cs-main">
        <header className="cs-topbar">
          <div>
            <p className="cs-welcome-label">
              YOUR PERSONAL SPACE
            </p>
            <h2>My Dashboard</h2>
          </div>

          <Link
            to="/profile"
            className="cs-profile text-decoration-none"
            style={{ color: "inherit" }}
          >
            <div className="cs-avatar">
              {(profile.name || "C").charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{profile.name}</strong>
              <p>Fashion Recycler</p>
            </div>
          </Link>
        </header>

        <section className="cs-welcome">
          <div className="cs-welcome-content">
            <span className="cs-welcome-tag">
              ♻ SUSTAINABLE FASHION
            </span>

            <h1>
              Welcome, {(profile.name || "User").split(" ")[0]}!
              <br />
              Give your wardrobe
              <br />
              a <em>new beginning.</em>
            </h1>

            <p>
              Discover pre-loved fashion, exchange clothes,
              and make sustainability part of your style.
            </p>

            <div className="cs-welcome-actions">
              <Link to="/browse" className="cs-primary-btn">
                Explore Clothes <span>→</span>
              </Link>

              <Link to="/add-clothing" className="cs-secondary-btn">
                + List an Item
              </Link>
            </div>
          </div>

          <div
            className="cs-welcome-art"
            aria-label="Clothing and nature"
          >
            <div className="cs-art-circle">🌿</div>
            <span className="cs-art-shirt">👚</span>
            <span className="cs-art-leaf">🍃</span>

            <div className="cs-art-note">
              <strong>Wear it again.</strong>
              <span>Love the planet.</span>
            </div>
          </div>
        </section>

        <section className="cs-stats">
          <div className="cs-stat-card">
            <div className="cs-stat-icon green">♧</div>
            <div>
              <p>My Listed Clothes</p>
              <h3>{String(clothingItems.length).padStart(2, "0")}</h3>
              <span>Items in your wardrobe</span>
            </div>
          </div>

          <div className="cs-stat-card">
            <div className="cs-stat-icon peach">⇄</div>
            <div>
              <p>Swap Requests</p>
              <h3>{String(swapRequests.length).padStart(2, "0")}</h3>
              <span>Requests you have sent</span>
            </div>
          </div>

          <div className="cs-stat-card">
            <div className="cs-stat-icon lavender">♡</div>
            <div>
              <p>Saved Items</p>
              <h3>{String(wishlist.length).padStart(2, "0")}</h3>
              <span>Your favourite clothes</span>
            </div>
          </div>
        </section>

        <section className="cs-panel" id="my-clothes">
          <div className="cs-panel-heading">
            <div>
              <p className="cs-section-label">YOUR WARDROBE</p>
              <h3>My Clothes</h3>
              <p className="cs-section-description">
                Clothes you have added for exchange.
              </p>
            </div>

            <div className="cs-heading-actions">
              <Link to="/browse" className="cs-text-link">
                Explore more →
              </Link>

              <Link
                to="/add-clothing"
                className="cs-add-clothing-btn"
              >
                + Add Clothing
              </Link>
            </div>
          </div>

          <div className="row g-3">
            {clothingItems.length > 0 ? (
              clothingItems.map((item, index) => {
                const imagePath =
                  item.image ||
                  item.imageUrl ||
                  item.imagePath ||
                  item.photo ||
                  "";

                const imageUrl = getImageUrl(imagePath);

                return (
                  <div
                    className="col-12 col-md-6 col-xl-4"
                    key={item.id ?? index}
                  >
                    <article className="cs-clothing-card">
                      <div
                        className={`cs-item-image cs-item-bg-${(index % 3) + 1}`}
                        style={{
                          position: "relative",
                          overflow: "hidden",
                        }}
                      >
                        <span className="cs-condition">
                          {item.condition || "Good"}
                        </span>

                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={item.name || item.title || "Clothing"}
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                            }}
                          />
                        ) : (
                          <span className="cs-item-emoji">
                            {item.emoji || "👕"}
                          </span>
                        )}
                      </div>

                      <div className="cs-item-details">
                        <p className="cs-item-category">
                          {item.category || "Clothing"}
                        </p>

                        <h5>
                          {item.title || item.name || "Untitled Clothing"}
                        </h5>

                        <div className="cs-item-meta">
                          <span>
                            Size: {item.size || "Not specified"}
                          </span>

                          <strong>
                            {item.value || "Value not set"}
                          </strong>
                        </div>

                        <Link to="/browse" className="cs-item-link">
                          Find a swap <span>→</span>
                        </Link>
                      </div>
                    </article>
                  </div>
                );
              })
            ) : (
              <div className="col-12">
                <div className="text-center py-5">
                  <div style={{ fontSize: "3rem" }}>👚</div>

                  <h5 className="mt-3">
                    Your wardrobe starts here
                  </h5>

                  <p className="text-muted">
                    You haven't added any clothes yet. Add your first item
                    to start your swapping journey.
                  </p>

                  <Link
                    to="/add-clothing"
                    className="cs-add-clothing-btn"
                  >
                    + Add Your First Item
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="cs-panel mt-4" id="saved-items">
          <div className="cs-panel-heading">
            <div>
              <p className="cs-section-label">YOUR FAVOURITES</p>
              <h3>Saved Clothes ♡</h3>
              <p className="cs-section-description">
                Clothes you liked and want to explore later.
              </p>
            </div>

            <Link to="/browse" className="cs-text-link">
              Explore more →
            </Link>
          </div>

          {wishlist.length > 0 ? (
            <div className="row g-3">
              {wishlist.map((item, index) => (
                <div
                  className="col-12 col-md-6 col-xl-4"
                  key={item.id ?? index}
                >
                  <article className="cs-clothing-card">
                    <div
                      className={`cs-item-image cs-item-bg-${(index % 3) + 1}`}
                    >
                      <span className="cs-item-emoji">
                        {item.emoji || "👕"}
                      </span>
                    </div>

                    <div className="cs-item-details">
                      <p className="cs-item-category">
                        {item.category || "Clothing"}
                      </p>

                      <h5>
                        {item.name || item.title || "Untitled Clothing"}
                      </h5>

                      <div className="cs-item-meta">
                        <span>
                          Size: {item.size || "Not specified"}
                        </span>

                        <strong>
                          {item.value || "Value not set"}
                        </strong>
                      </div>

                      <div className="d-flex gap-2 mt-3">
                        <Link
                          to={`/item-details/${item.id}`}
                          className="btn btn-outline-success btn-sm flex-grow-1"
                        >
                          View Details
                        </Link>

                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => removeFromWishlist(item.id)}
                        >
                          ♥ Remove
                        </button>
                      </div>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-5">
              <div style={{ fontSize: "2.5rem" }}>♡</div>

              <h5 className="mt-3">
                No saved clothes yet
              </h5>

              <p className="text-muted">
                Save your favourite clothes from Browse and they will appear here.
              </p>

              <Link to="/browse" className="btn btn-outline-success">
                Explore Clothes
              </Link>
            </div>
          )}
        </section>

        <section className="cs-panel mt-4" id="my-swap-requests">
          <div className="cs-panel-heading">
            <div>
              <p className="cs-section-label">YOUR EXCHANGES</p>
              <h3>My Swap Requests</h3>
              <p className="cs-section-description">
                Keep track of the clothing swaps you have requested.
              </p>
            </div>

            <Link to="/browse" className="cs-text-link">
              Find more clothes →
            </Link>
          </div>

          {swapRequests.length > 0 ? (
            <div className="d-flex flex-column gap-3">
              {[...swapRequests].reverse().map((request, index) => (
                <article
                  key={request.id ?? index}
                  className="border rounded-3 bg-white p-3 p-md-4"
                >
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                    <div>
                      <p className="text-success fw-semibold small mb-1">
                        YOU REQUESTED
                      </p>

                      <h5 className="fw-bold mb-1">
                        {request.requestedItem?.name || "Clothing item"}
                      </h5>

                      <p className="text-muted small mb-0">
                        Location: {request.requestedItem?.location || "Not specified"}
                      </p>

                      <p className="text-muted small mb-0">
                        Owner: {request.receiverName || "ClothSwap Member"}
                      </p>
                    </div>

                    <span
                      className={`badge rounded-pill ${
                        request.status === "Accepted"
                          ? "text-bg-success"
                          : request.status === "Rejected"
                          ? "text-bg-danger"
                          : "text-bg-warning"
                      }`}
                    >
                      {request.status || "Pending"}
                    </span>
                  </div>

                  <hr />

                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <p className="text-muted small mb-1">
                        YOUR OFFER
                      </p>

                      <strong>
                        {request.offeredItem?.name || "Not specified"}
                      </strong>

                      <p className="text-success small mb-0 mt-1">
                        {request.offeredItem?.value || "Value not set"}
                      </p>
                    </div>

                    <div className="col-12 col-md-6">
                      <p className="text-muted small mb-1">
                        REQUESTED ITEM VALUE
                      </p>

                      <strong>
                        {request.requestedItem?.value || "Value not set"}
                      </strong>
                    </div>
                  </div>

                  <div className="bg-light rounded-3 p-3 mt-3">
                    <p className="small fw-semibold mb-1">
                      Your message
                    </p>

                    <p className="text-muted mb-0">
                      {request.message || "No message provided"}
                    </p>
                  </div>

                  {request.createdAt && (
                    <p className="text-muted small mt-3 mb-0">
                      Sent on {new Date(request.createdAt).toLocaleDateString()}
                    </p>
                  )}

                  {request.status === "Accepted" && (
                    <Link
                      to={`/chat?requestId=${encodeURIComponent(request.id)}`}
                      className="btn btn-success mt-3"
                    >
                      ✉ Open Chat
                    </Link>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="text-center py-5">
              <div style={{ fontSize: "2.5rem" }}>💌</div>

              <h5 className="mt-3">
                No swap requests yet
              </h5>

              <p className="text-muted">
                When you send a swap request, it will appear here.
              </p>

              <Link to="/browse" className="btn btn-success">
                Browse Clothes
              </Link>
            </div>
          )}
        </section>

        <section className="cs-panel mt-4" id="incoming-swap-requests">
          <div className="cs-panel-heading">
            <div>
              <p className="cs-section-label">
                REQUESTS FROM OTHERS
              </p>

              <h3>Incoming Swap Requests</h3>

              <p className="cs-section-description">
                Review offers from other members and accept or reject them.
              </p>
            </div>
          </div>

          {incomingRequests.length > 0 ? (
            <div className="d-flex flex-column gap-3">
              {[...incomingRequests].reverse().map((request, index) => (
                <article
                  key={request.id ?? index}
                  className="border rounded-3 bg-white p-3 p-md-4"
                >
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                    <div>
                      <p className="text-success fw-semibold small mb-1">
                        REQUEST FROM
                      </p>

                      <h5 className="fw-bold mb-1">
                        {request.fromUser || "ClothSwap member"}
                      </h5>
                    </div>

                    <span
                      className={`badge rounded-pill ${
                        request.status === "Accepted"
                          ? "text-bg-success"
                          : request.status === "Rejected"
                          ? "text-bg-danger"
                          : "text-bg-warning"
                      }`}
                    >
                      {request.status || "Pending"}
                    </span>
                  </div>

                  <hr />

                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <p className="text-muted small mb-1">
                        THEY WANT
                      </p>

                      <strong>{request.requestedItem || "Not specified"}</strong>
                    </div>

                    <div className="col-12 col-md-6">
                      <p className="text-muted small mb-1">
                        THEY OFFER
                      </p>

                      <strong>{request.offeredItem || "Not specified"}</strong>
                    </div>
                  </div>

                  <div className="bg-light rounded-3 p-3 mt-3">
                    <p className="small fw-semibold mb-1">
                      Message
                    </p>

                    <p className="text-muted mb-0">
                      {request.message || "No message provided"}
                    </p>
                  </div>

                  {request.createdAt && (
                    <p className="text-muted small mt-3 mb-0">
                      Received on {new Date(request.createdAt).toLocaleDateString()}
                    </p>
                  )}

                  {(!request.status || request.status === "Pending") && (
                    <div className="d-flex flex-wrap gap-2 mt-3">
                      <button
                        type="button"
                        className="btn btn-success"
                        onClick={() =>
                          handleIncomingRequest(request.id, "Accepted")
                        }
                      >
                        Accept
                      </button>

                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={() =>
                          handleIncomingRequest(request.id, "Rejected")
                        }
                      >
                        Reject
                      </button>
                    </div>
                  )}

                  {request.status === "Accepted" && (
                    <div className="mt-3">
                      <Link
                        to={`/chat?requestId=${encodeURIComponent(request.id)}`}
                        className="btn btn-success"
                      >
                        ✉ Message {request.fromUser || "Member"}
                      </Link>
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="text-center py-5">
              <div style={{ fontSize: "2.5rem" }}>📩</div>

              <h5 className="mt-3">
                No incoming requests yet
              </h5>

              <p className="text-muted mb-0">
                When someone requests one of your clothes, it will appear here.
              </p>
            </div>
          )}
        </section>

        <section className="row g-3 cs-bottom-panels mt-3">
          <div className="col-12 col-lg-7">
            <div className="cs-bottom-card">
              <div className="cs-bottom-icon">💌</div>

              <div>
                <h4>Swap Requests</h4>

                <p>
                  You have {swapRequests.length} saved swap request(s).
                </p>

                <a href="#my-swap-requests">
                  View my requests →
                </a>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-5">
            <div className="cs-bottom-card">
              <div className="cs-bottom-icon">💬</div>

              <div>
                <h4>Stay Connected</h4>

                <p>
                  Chat with other clothing swap members.
                </p>

                <Link to="/chat">Open messages →</Link>
              </div>
            </div>
          </div>
        </section>

        <footer className="cs-footer">
          <span>Made with care for a greener wardrobe 🌱</span>
          <span>© ClothSwap</span>
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;
