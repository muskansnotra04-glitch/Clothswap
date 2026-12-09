
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

// Live backend URL
const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

// Clothing image URL
const getImageUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http")) return path;

  return `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;
};

// Demo clothes
const demoClothes = [
  {
    id: "demo-1",
    name: "Classic White T-Shirt",
    category: "T-Shirts",
    size: "M",
    condition: "Like New",
    location: "Ludhiana",
    value: "₹700",
    emoji: "👕",
    ownerName: "Alex",
    isDemo: true,
  },
  {
    id: "demo-2",
    name: "Blue Denim Jeans",
    category: "Jeans",
    size: "32",
    condition: "Good",
    location: "Chandigarh",
    value: "₹1,200",
    emoji: "👖",
    ownerName: "Sarah",
    isDemo: true,
  },
  {
    id: "demo-3",
    name: "Winter Jacket",
    category: "Jackets",
    size: "L",
    condition: "Like New",
    location: "Delhi",
    value: "₹1,800",
    emoji: "🧥",
    ownerName: "John",
    isDemo: true,
  },
  {
    id: "demo-4",
    name: "Floral Summer Dress",
    category: "Dresses",
    size: "S",
    condition: "Good",
    location: "Amritsar",
    value: "₹1,000",
    emoji: "👗",
    ownerName: "Emma",
    isDemo: true,
  },
];

const readArray = (key) => {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

const getItemId = (item) => String(item._id || item.id || "");

function Browse() {
  const [clothingItems, setClothingItems] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [locationText, setLocationText] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const loadClothes = async () => {
      try {
        const loggedInUser = JSON.parse(
          localStorage.getItem("clothswapUser") || "null"
        );

        setCurrentUser(loggedInUser);

        if (loggedInUser) {
          const userKey = String(
            loggedInUser.id || loggedInUser.email
          ).toLowerCase();

          setWishlist(readArray(`clothswapWishlist_${userKey}`));
        } else {
          setWishlist(readArray("clothswapWishlist"));
        }

        const response = await fetch(`${API_URL}/api/clothes`);

        if (!response.ok) {
          throw new Error("Unable to load clothes from server.");
        }

        const data = await response.json();

        const mongoClothes = Array.isArray(data)
          ? data
          : data.clothes || data.items || [];

        const formattedMongoClothes = mongoClothes.map((item) => ({
          ...item,
          id: getItemId(item),
          name: item.name || item.title || "Untitled Clothing",
          ownerId: item.ownerId || "",
          isDemo: false,
        }));

        const localClothes = [];

        readArray("clothswapItems").forEach((item) => {
          localClothes.push(item);
        });

        Object.keys(localStorage).forEach((key) => {
          if (key.startsWith("clothswapItems_")) {
            readArray(key).forEach((item) => {
              localClothes.push(item);
            });
          }
        });

        const allClothes = [...formattedMongoClothes];

        localClothes.forEach((item) => {
          const itemId = getItemId(item);

          const alreadyExists = allClothes.some(
            (existing) => getItemId(existing) === itemId
          );

          if (!alreadyExists) {
            allClothes.push({
              ...item,
              id: itemId,
              name: item.name || item.title || "Untitled Clothing",
              isDemo: false,
            });
          }
        });

        setClothingItems(allClothes);
        setLoadError("");
      } catch (error) {
        console.error("Browse loading error:", error);

        setLoadError(
          "Could not load the latest clothes from the server. Showing saved local items if available."
        );

        const localClothes = [];

        readArray("clothswapItems").forEach((item) => {
          localClothes.push(item);
        });

        Object.keys(localStorage).forEach((key) => {
          if (key.startsWith("clothswapItems_")) {
            readArray(key).forEach((item) => {
              localClothes.push(item);
            });
          }
        });

        const uniqueClothes = localClothes.filter(
          (item, index, array) =>
            array.findIndex(
              (other) => getItemId(other) === getItemId(item)
            ) === index
        );

        setClothingItems(uniqueClothes);
      } finally {
        setLoading(false);
      }
    };

    loadClothes();
  }, []);

  const currentUserKey = currentUser
    ? String(currentUser.id || currentUser.email).toLowerCase()
    : "";

  const formattedSavedClothes = clothingItems.map((item, index) => {
    const isOwner =
      currentUser &&
      item.ownerId &&
      String(item.ownerId).toLowerCase() === currentUserKey;

    return {
      ...item,
      id: item.id || item._id || `saved-${index}`,
      name: item.name || item.title || "Untitled Clothing",
      category: item.category || "Other",
      size: item.size || "Not specified",
      condition: item.condition || "Not specified",
      location: item.location || "",
      value: item.value || "Value not set",
      emoji: item.emoji || "👕",
      isOwner: Boolean(isOwner),
    };
  });

  const clothes = [
    ...formattedSavedClothes,
    ...demoClothes.map((item) => ({
      ...item,
      isOwner: false,
    })),
  ];

  const categories = [
    ...new Set(clothes.map((item) => item.category)),
  ];

  const toggleWishlist = (item) => {
    if (!currentUser) {
      alert("Please login to save clothes.");
      return;
    }

    if (item.isOwner) {
      alert("You cannot save your own clothing.");
      return;
    }

    const alreadySaved = wishlist.some(
      (savedItem) =>
        String(savedItem.id || savedItem._id) === String(item.id)
    );

    const updatedWishlist = alreadySaved
      ? wishlist.filter(
          (savedItem) =>
            String(savedItem.id || savedItem._id) !== String(item.id)
        )
      : [...wishlist, item];

    setWishlist(updatedWishlist);

    localStorage.setItem(
      `clothswapWishlist_${currentUserKey}`,
      JSON.stringify(updatedWishlist)
    );
  };

  const filteredClothes = clothes.filter((item) => {
    const search = searchText.trim().toLowerCase();
    const location = locationText.trim().toLowerCase();

    const matchesSearch =
      item.name.toLowerCase().includes(search) ||
      item.category.toLowerCase().includes(search) ||
      (item.brand || "").toLowerCase().includes(search);

    const matchesCategory =
      selectedCategory === "All Categories" ||
      item.category.toLowerCase() === selectedCategory.toLowerCase();

    const matchesLocation = (item.location || "")
      .toLowerCase()
      .includes(location);

    return matchesSearch && matchesCategory && matchesLocation;
  });

  return (
    <div className="bg-light min-vh-100">
      <div className="container py-5">

        <div className="text-center mb-5">
          <p className="text-success fw-semibold mb-2">
            EXPLORE CLOTHES
          </p>

          <h1 className="fw-bold">
            Find Something You'll Love
          </h1>

          <p className="text-muted">
            Discover clothes available for swapping near you.
          </p>

          <Link
            to="/dashboard"
            className="btn btn-outline-success btn-sm mt-2"
          >
            ← Back to Dashboard
          </Link>

          <div className="mt-3">
            <span className="badge rounded-pill text-bg-light border">
              ♡ {wishlist.length} Saved Items
            </span>
          </div>
        </div>

        <div className="card border-0 shadow-sm p-4 mb-5">
          <div className="row g-3">

            <div className="col-md-4">
              <label className="form-label fw-semibold">
                Search
              </label>

              <input
                type="text"
                className="form-control"
                placeholder="Search clothes..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>

            <div className="col-md-3">
              <label className="form-label fw-semibold">
                Category
              </label>

              <select
                className="form-select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="All Categories">
                  All Categories
                </option>

                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-3">
              <label className="form-label fw-semibold">
                Location
              </label>

              <input
                type="text"
                className="form-control"
                placeholder="e.g. Ludhiana"
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
              />
            </div>

            <div className="col-md-2 d-flex align-items-end">
              <button
                type="button"
                className="btn btn-success w-100"
                onClick={() => {
                  setSearchText(searchText.trim());
                  setLocationText(locationText.trim());
                }}
              >
                🔍 Search
              </button>
            </div>

          </div>
        </div>

        <div className="d-flex justify-content-between align-items-center mb-3">
          <h4 className="fw-bold mb-0">
            Available Clothes
          </h4>

          <span className="text-muted small">
            {filteredClothes.length} items found
          </span>
        </div>

        {loading && (
          <div className="text-center py-5">
            <div className="spinner-border text-success" role="status" />
            <p className="text-muted mt-3">Loading clothes...</p>
          </div>
        )}

        {!loading && loadError && (
          <div className="alert alert-warning">
            {loadError}
          </div>
        )}

        {!loading && (
          <div className="row g-4">
            {filteredClothes.length > 0 ? (
              filteredClothes.map((item, index) => {
                const isSaved = wishlist.some(
                  (savedItem) =>
                    String(savedItem.id || savedItem._id) ===
                    String(item.id)
                );

                const imagePath =
                  item.image || item.imageUrl || item.photo || "";

                return (
                  <div
                    className="col-sm-6 col-lg-3"
                    key={`${item.id}-${index}`}
                  >
                    <div className="card h-100 border-0 shadow-sm">

                      <div
                        className="position-relative d-flex align-items-center justify-content-center bg-body-secondary overflow-hidden"
                        style={{ height: "220px" }}
                      >
                        {imagePath ? (
                          <img
                            src={getImageUrl(imagePath)}
                            alt={item.name}
                            className="w-100 h-100"
                            style={{
                              objectFit: "cover",
                            }}
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                              e.currentTarget.nextSibling.style.display = "flex";
                            }}
                          />
                        ) : null}

                        <div
                          className="align-items-center justify-content-center w-100 h-100"
                          style={{
                            display: imagePath ? "none" : "flex",
                            fontSize: "80px",
                          }}
                        >
                          {item.emoji}
                        </div>

                        {!item.isOwner && (
                          <button
                            type="button"
                            className={`btn position-absolute top-0 end-0 m-2 rounded-circle shadow-sm ${
                              isSaved ? "btn-success" : "btn-light"
                            }`}
                            style={{
                              width: "42px",
                              height: "42px",
                              fontSize: "21px",
                              lineHeight: 1,
                            }}
                            onClick={() => toggleWishlist(item)}
                          >
                            {isSaved ? "♥" : "♡"}
                          </button>
                        )}
                      </div>

                      <div className="card-body">
                        <p className="text-success small fw-semibold mb-1">
                          {item.category}
                        </p>

                        <h5 className="card-title fw-bold">
                          {item.name}
                        </h5>

                        <p className="text-muted small mb-2">
                          Size: {item.size}
                        </p>

                        <p className="text-muted small mb-2">
                          Condition: {item.condition}
                        </p>

                        <p className="text-muted small mb-2">
                          📍 {item.location || "Location not provided"}
                        </p>

                        {item.ownerName && (
                          <p className="text-muted small mb-2">
                            Listed by: {item.ownerName}
                          </p>
                        )}

                        <div className="d-flex justify-content-between align-items-center gap-2">
                          <strong>{item.value}</strong>

                          {item.isOwner ? (
                            <span className="badge text-bg-success">
                              Your Listing
                            </span>
                          ) : (
                            <Link
                              to={`/item-details/${item.id}`}
                              className="btn btn-outline-success btn-sm"
                            >
                              View Details
                            </Link>
                          )}
                        </div>
                      </div>

                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-12">
                <div className="text-center bg-white rounded-3 shadow-sm py-5 px-3">
                  <div style={{ fontSize: "3rem" }}>🔎</div>

                  <h5 className="mt-3">No clothes found</h5>

                  <p className="text-muted">
                    Try another search term, category, or location.
                  </p>

                  <button
                    type="button"
                    className="btn btn-outline-success"
                    onClick={() => {
                      setSearchText("");
                      setSelectedCategory("All Categories");
                      setLocationText("");
                    }}
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

export default Browse;
