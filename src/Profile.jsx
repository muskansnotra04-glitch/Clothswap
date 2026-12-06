
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const readArray = (key) => {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

const getItemName = (item) => {
  if (!item) return "Clothing";
  if (typeof item === "string") return item;
  return item.name || item.title || "Clothing";
};

function Profile() {
  const [profile, setProfile] = useState({
    name: "ClothSwap Member",
    email: "",
    location: "",
    phone: "",
    bio: "",
  });

  const [clothingItems, setClothingItems] = useState([]);
  const [swapRequests, setSwapRequests] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);

  const [editing, setEditing] = useState(false);
  const [userKey, setUserKey] = useState("");
  const [userId, setUserId] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load profile and marketplace data from MongoDB
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const loggedInUser = JSON.parse(
          localStorage.getItem("clothswapUser") || "null"
        );

        if (!loggedInUser) {
          setLoading(false);
          return;
        }

        const currentUserId = String(loggedInUser.id || "");
        const currentUserKey = String(
          loggedInUser.id || loggedInUser.email || ""
        ).toLowerCase();

        setUserId(currentUserId);
        setUserKey(currentUserKey);

        const savedProfile = JSON.parse(
          localStorage.getItem(
            `clothswapProfile_${currentUserKey}`
          ) || "null"
        );

        // Show cached profile while fetching fresh data
        setProfile({
          name:
            savedProfile?.name ||
            loggedInUser.name ||
            "ClothSwap Member",
          email: savedProfile?.email || loggedInUser.email || "",
          location: savedProfile?.location || "",
          phone: savedProfile?.phone || "",
          bio: savedProfile?.bio || "",
        });

        if (!currentUserId) {
          throw new Error("Your account ID is missing. Please login again.");
        }

        const [
          profileResponse,
          clothesResponse,
          sentResponse,
          receivedResponse,
        ] = await Promise.all([
          fetch(`/api/profile/${encodeURIComponent(currentUserId)}`),
          fetch(`/api/clothes/user/${encodeURIComponent(currentUserId)}`),
          fetch(`/api/swap-requests/sent/${encodeURIComponent(currentUserId)}`),
          fetch(`/api/swap-requests/received/${encodeURIComponent(currentUserId)}`),
        ]);

        const profileData = await profileResponse.json();
        const clothesData = await clothesResponse.json();
        const sentData = await sentResponse.json();
        const receivedData = await receivedResponse.json();

        if (!profileResponse.ok || !profileData.success) {
          throw new Error(
            profileData.message || "Could not load profile."
          );
        }

        const freshProfile = {
          name: profileData.profile.name || "ClothSwap Member",
          email: profileData.profile.email || "",
          location: profileData.profile.location || "",
          phone: profileData.profile.phone || "",
          bio: profileData.profile.bio || "",
        };

        setProfile(freshProfile);

        localStorage.setItem(
          `clothswapProfile_${currentUserKey}`,
          JSON.stringify(freshProfile)
        );

        if (clothesResponse.ok && clothesData.success !== false) {
          const items = (clothesData.clothes || clothesData.items || []).map(
            (item) => ({
              ...item,
              id: String(item._id || item.id),
              name: item.name || item.title || "Clothing Item",
            })
          );

          setClothingItems(items);
        } else {
          setClothingItems(
            readArray(`clothswapItems_${currentUserKey}`)
          );
        }

        if (sentResponse.ok && sentData.success !== false) {
          const sent = (sentData.requests || []).map((request) => ({
            ...request,
            id: String(request._id || request.id),
          }));

          setSwapRequests(sent);
        } else {
          setSwapRequests(
            readArray(`clothswapRequests_${currentUserKey}`)
          );
        }

        if (receivedResponse.ok && receivedData.success !== false) {
          const received = (receivedData.requests || []).map(
            (request) => ({
              ...request,
              id: String(request._id || request.id),
            })
          );

          setIncomingRequests(received);
        } else {
          setIncomingRequests(
            readArray(`clothswapIncomingRequests_${currentUserKey}`)
          );
        }
      } catch (error) {
        console.error("Profile loading error:", error);

        if (userKey) {
          setClothingItems(
            readArray(`clothswapItems_${userKey}`)
          );

          setSwapRequests(
            readArray(`clothswapRequests_${userKey}`)
          );

          setIncomingRequests(
            readArray(`clothswapIncomingRequests_${userKey}`)
          );
        }
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  // Handle profile changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setProfile((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Save profile to MongoDB
  const handleSave = async (e) => {
    e.preventDefault();

    if (!userId || !userKey) {
      alert("Please login again.");
      return;
    }

    if (!profile.name.trim() || !profile.email.trim()) {
      alert("Name and email are required.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        `/api/profile/${encodeURIComponent(userId)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: profile.name,
            email: profile.email,
            location: profile.location,
            phone: profile.phone,
            bio: profile.bio,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to update profile."
        );
      }

      const updatedProfile = {
        name: data.profile.name,
        email: data.profile.email,
        location: data.profile.location || "",
        phone: data.profile.phone || "",
        bio: data.profile.bio || "",
      };

      setProfile(updatedProfile);

      localStorage.setItem(
        `clothswapProfile_${userKey}`,
        JSON.stringify(updatedProfile)
      );

      const loggedInUser = JSON.parse(
        localStorage.getItem("clothswapUser") || "null"
      );

      if (loggedInUser) {
        localStorage.setItem(
          "clothswapUser",
          JSON.stringify({
            ...loggedInUser,
            name: updatedProfile.name,
            email: updatedProfile.email,
          })
        );
      }

      setEditing(false);
      alert("Profile updated successfully!");

    } catch (error) {
      console.error("Profile saving error:", error);
      alert(error.message || "Unable to save profile.");
    } finally {
      setSaving(false);
    }
  };

  const initials = profile.name
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("") || "U";

  const acceptedOutgoing = swapRequests.filter(
    (request) => request.status === "Accepted"
  ).length;

  const acceptedIncoming = incomingRequests.filter(
    (request) => request.status === "Accepted"
  ).length;

  if (loading) {
    return (
      <div
        className="min-vh-100 d-flex justify-content-center align-items-center"
        style={{ backgroundColor: "#f4f3e9" }}
      >
        <h5 style={{ color: "#245b42" }}>
          Loading your profile...
        </h5>
      </div>
    );
  }

  return (
    <div
      className="min-vh-100 py-4"
      style={{ backgroundColor: "#f4f3e9" }}
    >
      <div className="container">

        {/* Top Navigation */}
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">

          <div>
            <h3 className="fw-bold mb-1" style={{ color: "#245b42" }}>
              ClothSwap
            </h3>

            <small className="text-muted">
              Your marketplace account
            </small>
          </div>

          <Link to="/dashboard" className="btn btn-outline-success">
            ← Dashboard
          </Link>

        </div>

        {/* Member Identity */}
        <div className="card border-0 shadow-sm rounded-4 mb-4 overflow-hidden">

          <div
            className="p-4 text-white"
            style={{ backgroundColor: "#245b42" }}
          >
            <small className="text-uppercase">
              Member Account
            </small>

            <h3 className="fw-bold mt-2 mb-0">
              My ClothSwap Profile
            </h3>

            <p className="mb-0 mt-1">
              Manage your clothing exchange activity in one place.
            </p>
          </div>

          <div className="card-body p-4">

            <div className="row align-items-center">

              <div className="col-md-2 text-center mb-3 mb-md-0">

                <div
                  className="rounded-circle mx-auto d-flex align-items-center justify-content-center text-white fw-bold"
                  style={{
                    width: "95px",
                    height: "95px",
                    backgroundColor: "#245b42",
                    fontSize: "32px",
                    border: "5px solid #e7eee5",
                  }}
                >
                  {initials}
                </div>

              </div>

              <div className="col-md-7 text-center text-md-start">

                <h4 className="fw-bold mb-1">
                  {profile.name}
                </h4>

                <p className="text-muted mb-1">
                  {profile.email || "Email not added"}
                </p>

                <p className="text-muted mb-0">
                  <span className="me-2">📍</span>
                  {profile.location || "Location not added"}
                </p>

              </div>

              <div className="col-md-3 text-center text-md-end mt-3 mt-md-0">

                <button
                  type="button"
                  className="btn btn-success px-4"
                  onClick={() => setEditing(!editing)}
                >
                  {editing ? "Close Editor" : "Edit Profile"}
                </button>

              </div>

            </div>

          </div>
        </div>

        {/* Edit Profile */}
        {editing && (

          <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">

            <h5 className="fw-bold mb-3" style={{ color: "#245b42" }}>
              Update Account Information
            </h5>

            <form onSubmit={handleSave}>

              <div className="row">

                <div className="col-md-6 mb-3">
                  <label className="form-label">Full Name</label>

                  <input
                    type="text"
                    name="name"
                    className="form-control"
                    value={profile.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="col-md-6 mb-3">
                  <label className="form-label">Email</label>

                  <input
                    type="email"
                    name="email"
                    className="form-control"
                    value={profile.email}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="col-md-6 mb-3">
                  <label className="form-label">Location</label>

                  <input
                    type="text"
                    name="location"
                    className="form-control"
                    value={profile.location}
                    onChange={handleChange}
                  />
                </div>

                <div className="col-md-6 mb-3">
                  <label className="form-label">Phone Number</label>

                  <input
                    type="text"
                    name="phone"
                    className="form-control"
                    value={profile.phone}
                    onChange={handleChange}
                  />
                </div>

                <div className="col-12 mb-3">
                  <label className="form-label">About Me</label>

                  <textarea
                    name="bio"
                    className="form-control"
                    rows="3"
                    value={profile.bio}
                    onChange={handleChange}
                    placeholder="Tell other members about yourself..."
                  />
                </div>

              </div>

              <button
                type="submit"
                className="btn btn-success me-2"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setEditing(false)}
                disabled={saving}
              >
                Cancel
              </button>

            </form>

          </div>
        )}

        {/* Marketplace Statistics */}
        <div className="row g-3 mb-4">

          <div className="col-6 col-lg-3">
            <div className="card border-0 shadow-sm rounded-4 h-100 p-3">
              <div className="fs-3">👕</div>

              <h3 className="fw-bold mb-0" style={{ color: "#245b42" }}>
                {clothingItems.length}
              </h3>

              <small className="text-muted">Listed Clothes</small>
            </div>
          </div>

          <div className="col-6 col-lg-3">
            <div className="card border-0 shadow-sm rounded-4 h-100 p-3">
              <div className="fs-3">📤</div>

              <h3 className="fw-bold mb-0" style={{ color: "#245b42" }}>
                {swapRequests.length}
              </h3>

              <small className="text-muted">Sent Requests</small>
            </div>
          </div>

          <div className="col-6 col-lg-3">
            <div className="card border-0 shadow-sm rounded-4 h-100 p-3">
              <div className="fs-3">📥</div>

              <h3 className="fw-bold mb-0" style={{ color: "#245b42" }}>
                {incomingRequests.length}
              </h3>

              <small className="text-muted">Received Requests</small>
            </div>
          </div>

          <div className="col-6 col-lg-3">
            <div className="card border-0 shadow-sm rounded-4 h-100 p-3">
              <div className="fs-3">🤝</div>

              <h3 className="fw-bold mb-0" style={{ color: "#245b42" }}>
                {acceptedOutgoing + acceptedIncoming}
              </h3>

              <small className="text-muted">Accepted Requests</small>
            </div>
          </div>

        </div>

        {/* My Listings */}
        <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">

          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">

            <div>
              <h5 className="fw-bold mb-1" style={{ color: "#245b42" }}>
                My Clothing Listings
              </h5>

              <small className="text-muted">
                Clothes you have added for exchange
              </small>
            </div>

            <Link to="/add-clothing" className="btn btn-success btn-sm">
              + Add New Clothing
            </Link>

          </div>

          {clothingItems.length === 0 ? (

            <div className="text-center py-4">

              <div className="fs-1">👚</div>

              <h6 className="fw-bold mt-2">
                No clothing listed yet
              </h6>

              <p className="text-muted mb-3">
                Start your exchange journey by listing your first item.
              </p>

              <Link to="/add-clothing" className="btn btn-outline-success">
                Add Clothing
              </Link>

            </div>

          ) : (

            <div className="row g-3">

              {clothingItems.map((item, index) => (

                <div
                  className="col-md-6 col-lg-4"
                  key={item.id || index}
                >

                  <div className="card h-100 rounded-3 overflow-hidden">

                    {(item.image || item.imageUrl || item.photo) ? (

                      <img
                        src={item.image || item.imageUrl || item.photo}
                        alt={item.name || "Clothing"}
                        className="card-img-top"
                        style={{
                          height: "180px",
                          objectFit: "cover",
                        }}
                      />

                    ) : (

                      <div
                        className="d-flex justify-content-center align-items-center"
                        style={{
                          height: "140px",
                          backgroundColor: "#e8eee7",
                          fontSize: "48px",
                        }}
                      >
                        {item.emoji || "👕"}
                      </div>

                    )}

                    <div className="card-body">

                      <h6 className="fw-bold">
                        {item.name || item.title || "Clothing Item"}
                      </h6>

                      <p className="text-muted small mb-2">
                        {item.category || "Clothing"}
                      </p>

                      <div className="d-flex justify-content-between small mb-2">
                        <span>Size: {item.size || "N/A"}</span>
                        <span>{item.condition || "Condition N/A"}</span>
                      </div>

                      <div className="d-flex justify-content-between align-items-center">

                        <strong style={{ color: "#245b42" }}>
                          {String(item.value || item.price || "N/A").startsWith("₹")
                            ? item.value || item.price
                            : `₹${item.value || item.price || "N/A"}`}
                        </strong>

                        <small className="text-muted">
                          📍 {item.location || "Location N/A"}
                        </small>

                      </div>

                    </div>
                  </div>

                </div>

              ))}

            </div>

          )}

        </div>

        {/* Swap Activity */}
        <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">

          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">

            <div>
              <h5 className="fw-bold mb-1" style={{ color: "#245b42" }}>
                My Swap Activity
              </h5>

              <small className="text-muted">
                Track your clothing exchange requests
              </small>
            </div>

            <Link to="/dashboard" className="btn btn-outline-success btn-sm">
              View Dashboard
            </Link>

          </div>

          {swapRequests.length === 0 ? (

            <p className="text-muted mb-0">
              You haven't sent any swap requests yet.
            </p>

          ) : (

            <div className="table-responsive">

              <table className="table align-middle">

                <thead>
                  <tr>
                    <th>Requested Item</th>
                    <th>Offered Item</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>

                  {swapRequests.map((request, index) => (

                    <tr key={request.id || index}>

                      <td>
                        {getItemName(request.requestedItem)}
                      </td>

                      <td>
                        {getItemName(request.offeredItem)}
                      </td>

                      <td>
                        <span
                          className={`badge ${
                            request.status === "Accepted"
                              ? "bg-success"
                              : request.status === "Rejected"
                              ? "bg-danger"
                              : "bg-warning text-dark"
                          }`}
                        >
                          {request.status || "Pending"}
                        </span>
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </div>

        {/* Quick Actions */}
        <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">

          <h5 className="fw-bold mb-3" style={{ color: "#245b42" }}>
            Quick Actions
          </h5>

          <div className="row g-3">

            <div className="col-md-4">
              <Link
                to="/browse"
                className="btn btn-outline-success w-100 py-3"
              >
                🔍 Browse Clothes
              </Link>
            </div>

            <div className="col-md-4">
              <Link
                to="/add-clothing"
                className="btn btn-outline-success w-100 py-3"
              >
                ➕ List Clothing
              </Link>
            </div>

            <div className="col-md-4">
              <Link
                to="/dashboard"
                className="btn btn-outline-success w-100 py-3"
              >
                📊 Open Dashboard
              </Link>
            </div>

          </div>

        </div>

        {/* Footer */}
        <div className="text-center py-3">
          <small className="text-muted">
            ClothSwap – Give Clothes a Second Life ♻️
          </small>
        </div>

      </div>
    </div>
  );
}

export default Profile;
