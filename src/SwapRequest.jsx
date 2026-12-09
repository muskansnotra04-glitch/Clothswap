
import { useEffect, useState } from "react";
import {
  Link,
  useSearchParams,
  useNavigate,
} from "react-router-dom";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const demoClothes = [
  {
    id: "demo-1",
    name: "Classic White T-Shirt",
    category: "T-Shirts",
    brand: "H&M",
    size: "M",
    condition: "Like New",
    location: "Ludhiana",
    value: "₹700",
    emoji: "👕",
  },
  {
    id: "demo-2",
    name: "Blue Denim Jeans",
    category: "Jeans",
    brand: "Levi's",
    size: "32",
    condition: "Good",
    location: "Chandigarh",
    value: "₹1,200",
    emoji: "👖",
  },
  {
    id: "demo-3",
    name: "Winter Jacket",
    category: "Jackets",
    brand: "Zara",
    size: "L",
    condition: "Like New",
    location: "Delhi",
    value: "₹1,800",
    emoji: "🧥",
  },
  {
    id: "demo-4",
    name: "Floral Summer Dress",
    category: "Dresses",
    brand: "H&M",
    size: "S",
    condition: "Good",
    location: "Amritsar",
    value: "₹1,000",
    emoji: "👗",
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

const getId = (item) => String(item._id || item.id || "");

const formatClothing = (clothing) => ({
  ...clothing,
  id: getId(clothing),
  name: clothing.name || clothing.title || "Untitled Clothing",
  category: clothing.category || "Clothing",
  brand: clothing.brand || "Not specified",
  size: clothing.size || "Not specified",
  condition: clothing.condition || "Not specified",
  location: clothing.location || "Not specified",
  value: clothing.value
    ? String(clothing.value).startsWith("₹")
      ? String(clothing.value)
      : `₹${clothing.value}`
    : "Value not set",
  emoji: clothing.emoji || "👕",
});

function SwapRequest() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const itemId = searchParams.get("itemId");

  const [message, setMessage] = useState("");
  const [selectedItem, setSelectedItem] = useState("");
  const [allClothes, setAllClothes] = useState([]);
  const [myClothes, setMyClothes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  let loggedInUser = null;

  try {
    loggedInUser = JSON.parse(
      localStorage.getItem("clothswapUser") || "null"
    );
  } catch {
    loggedInUser = null;
  }

  const userKey = loggedInUser
    ? String(loggedInUser.id || loggedInUser.email || "").toLowerCase()
    : "";

  const profile = userKey
    ? (() => {
        try {
          return (
            JSON.parse(
              localStorage.getItem(`clothswapProfile_${userKey}`) || "null"
            ) || loggedInUser
          );
        } catch {
          return loggedInUser;
        }
      })()
    : {};

  useEffect(() => {
    const loadClothes = async () => {
      try {
        const response = await fetch(`${API_URL}/api/clothes`);

        if (!response.ok) {
          throw new Error("Could not load clothing from server.");
        }

        const data = await response.json();

        const mongoItems = Array.isArray(data)
          ? data
          : data.items || data.clothes || [];

        const formattedMongoItems = mongoItems.map(formatClothing);

        let ownMongoItems = [];

        if (loggedInUser?.id) {
          const ownResponse = await fetch(
            `${API_URL}/api/clothes/user/${encodeURIComponent(String(loggedInUser.id))}`
          );

          if (ownResponse.ok) {
            const ownData = await ownResponse.json();

            ownMongoItems = (
              Array.isArray(ownData)
                ? ownData
                : ownData.items || ownData.clothes || []
            ).map(formatClothing);
          }
        }

        const localItems = [
          ...readArray("clothswapItems"),
          ...readArray(`clothswapItems_${userKey}`),
        ];

        Object.keys(localStorage).forEach((key) => {
          if (
            key.startsWith("clothswapItems_") &&
            key !== `clothswapItems_${userKey}`
          ) {
            localItems.push(...readArray(key));
          }
        });

        const combinedItems = [
          ...formattedMongoItems,
          ...localItems.map(formatClothing),
        ];

        const uniqueItems = Array.from(
          new Map(
            combinedItems
              .filter((item) => item.id)
              .map((item) => [item.id, item])
          ).values()
        );

        const ownItems =
          ownMongoItems.length > 0
            ? ownMongoItems
            : localItems
                .map(formatClothing)
                .filter((item) => {
                  const owner = String(
                    item.ownerId || item.ownerEmail || ""
                  ).toLowerCase();

                  return owner === userKey;
                });

        setAllClothes(uniqueItems);
        setMyClothes(ownItems);
        setLoadError("");

      } catch (error) {
        console.error("Swap clothing loading error:", error);

        setLoadError(
          "Server connection failed. Showing locally saved clothes where available."
        );

        const localItems = [...readArray("clothswapItems")];

        Object.keys(localStorage).forEach((key) => {
          if (key.startsWith("clothswapItems_")) {
            localItems.push(...readArray(key));
          }
        });

        const formattedLocal = localItems.map(formatClothing);

        const uniqueItems = Array.from(
          new Map(
            formattedLocal
              .filter((item) => item.id)
              .map((item) => [item.id, item])
          ).values()
        );

        setAllClothes(uniqueItems);

        setMyClothes(
          uniqueItems.filter((item) => {
            const owner = String(
              item.ownerId || item.ownerEmail || ""
            ).toLowerCase();

            return owner === userKey;
          })
        );

      } finally {
        setLoading(false);
      }
    };

    loadClothes();
  }, []);

  const requestedItem = [
    ...allClothes,
    ...demoClothes.map(formatClothing),
  ].find((clothing) => String(clothing.id) === String(itemId));

  const ownerKey = requestedItem
    ? String(
        requestedItem.ownerId || requestedItem.ownerEmail || ""
      ).toLowerCase()
    : "";

  const isOwnListing =
    requestedItem && ownerKey && ownerKey === userKey;

  const offerableClothes = myClothes.filter(
    (clothing) => String(clothing.id) !== String(itemId)
  );

  const offeredItem = offerableClothes.find(
    (clothing) => String(clothing.id) === String(selectedItem)
  );

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!loggedInUser || !userKey) {
      alert("Please login before sending a swap request.");
      navigate("/login");
      return;
    }

    if (!requestedItem) {
      alert("Please select a clothing item from Browse first.");
      return;
    }

    if (isOwnListing) {
      alert("You cannot send a swap request for your own clothing.");
      return;
    }

    if (!selectedItem || !offeredItem) {
      alert("Please select your clothing to offer.");
      return;
    }

    if (!message.trim()) {
      alert("Please write a message.");
      return;
    }

    const ownerId = String(requestedItem.ownerId || "");

    if (!ownerId) {
      alert(
        "This is a demo listing. Please select clothing listed by a real ClothSwap member."
      );
      return;
    }

    if (ownerId === String(loggedInUser.id)) {
      alert("You cannot send a swap request for your own clothing.");
      return;
    }

    if (!loggedInUser.id) {
      alert("Your account ID is missing. Please login again.");
      return;
    }

    try {
      const senderName =
        profile.name || loggedInUser.name || "ClothSwap Member";

      const senderEmail =
        profile.email || loggedInUser.email || "";

      const requestData = {
        requesterId: String(loggedInUser.id),
        requesterKey: userKey,
        requesterName: senderName,
        requesterEmail: senderEmail,

        ownerId,
        ownerKey: ownerId.toLowerCase(),
        ownerName: requestedItem.ownerName || "ClothSwap Member",
        ownerEmail: requestedItem.ownerEmail || "",

        requestedItem: {
          id: String(requestedItem.id),
          name: requestedItem.name,
          value: requestedItem.value,
          location: requestedItem.location,
        },

        offeredItem: {
          id: String(offeredItem.id),
          name: offeredItem.name,
          value: offeredItem.value,
        },

        message: message.trim(),
      };

      const response = await fetch(`${API_URL}/api/swap-requests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not send swap request.");
      }

      alert(
        "Swap request sent successfully! The owner can now see it in their Dashboard."
      );

      setSelectedItem("");
      setMessage("");

    } catch (error) {
      console.error("Swap request error:", error);

      alert(
        error.message || "Could not send your request. Please try again."
      );
    }
  };

  if (!loggedInUser) {
    return (
      <div className="bg-light min-vh-100">
        <div className="container py-5">
          <h2 className="fw-bold">Login Required</h2>
          <p className="text-muted">
            Please login to your ClothSwap account before sending a swap request.
          </p>
          <Link to="/login" className="btn btn-success">
            Login
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-light min-vh-100">
        <div className="container py-5 text-center">
          <div className="spinner-border text-success" role="status" />
          <p className="text-muted mt-3">Loading swap details...</p>
        </div>
      </div>
    );
  }

  if (!requestedItem) {
    return (
      <div className="bg-light min-vh-100">
        <div className="container py-5">
          {loadError && (
            <div className="alert alert-warning">{loadError}</div>
          )}
          <h2 className="fw-bold">Choose an item to swap</h2>
          <p className="text-muted">
            Open a clothing item in Browse and click Request Swap to start your request.
          </p>
          <Link to="/browse" className="btn btn-success">
            Browse Clothing
          </Link>
        </div>
      </div>
    );
  }

  if (isOwnListing) {
    return (
      <div className="bg-light min-vh-100">
        <div className="container py-5">
          <h2 className="fw-bold">This is your own listing</h2>
          <p className="text-muted">
            You cannot send a swap request for your own clothing.
          </p>
          <Link to="/browse" className="btn btn-success">
            Back to Browse
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-light min-vh-100">
      <div className="container py-5">
        <Link to="/browse" className="btn btn-outline-success mb-4">
          ← Back to Browse
        </Link>

        {loadError && (
          <div className="alert alert-warning">{loadError}</div>
        )}

        <div className="row justify-content-center">
          <div className="col-md-8 col-lg-7">
            <div className="card border-0 shadow-sm">
              <div className="card-body p-4 p-md-5">
                <p className="text-success fw-semibold mb-2">
                  SWAP REQUEST
                </p>

                <h2 className="fw-bold mb-2">
                  Request a Clothing Swap
                </h2>

                <p className="text-muted mb-4">
                  Choose one of your listed clothes to offer in exchange.
                </p>

                <div className="border border-success rounded-3 p-4 mb-4 bg-white">
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <div>
                      <small className="text-success fw-semibold">
                        YOU'RE REQUESTING
                      </small>

                      <h4 className="fw-bold mt-1 mb-1">
                        {requestedItem.name}
                      </h4>

                      <p className="text-muted mb-0">
                        {requestedItem.brand} · Size {requestedItem.size}
                        {" · "}{requestedItem.condition}
                      </p>
                    </div>

                    <span className="fs-1">{requestedItem.emoji}</span>
                  </div>

                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 border-top pt-3">
                    <span className="text-muted">
                      📍 {requestedItem.location}
                    </span>

                    <span className="fw-semibold text-success">
                      Estimated Value: {requestedItem.value}
                    </span>
                  </div>

                  {requestedItem.ownerName && (
                    <div className="small text-muted mt-2">
                      Listed by: {requestedItem.ownerName}
                    </div>
                  )}
                </div>

                <form onSubmit={handleSubmit}>
                  <div className="mb-4">
                    <label className="form-label fw-semibold">
                      What would you like to offer?
                    </label>

                    <select
                      className="form-select"
                      value={selectedItem}
                      onChange={(e) => setSelectedItem(e.target.value)}
                      required
                    >
                      <option value="">Choose your clothing</option>

                      {offerableClothes.map((clothing) => (
                        <option
                          key={clothing.id}
                          value={String(clothing.id)}
                        >
                          {clothing.name} — {clothing.value}
                        </option>
                      ))}
                    </select>

                    <small className="text-muted">
                      Only clothes you've listed in your account are available here.
                    </small>

                    {offerableClothes.length === 0 && (
                      <p className="text-danger small mt-2 mb-0">
                        You have no other listed clothes to offer. Add a clothing item first.
                      </p>
                    )}

                    {offeredItem && (
                      <div className="bg-white border rounded-3 p-3 mt-3">
                        <span className="fs-3 me-2">
                          {offeredItem.emoji}
                        </span>

                        <strong>{offeredItem.name}</strong>

                        <div className="text-muted small mt-1">
                          Your offer · {offeredItem.value}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mb-4">
                    <label className="form-label fw-semibold">
                      Message to the owner
                    </label>

                    <textarea
                      className="form-control"
                      rows="5"
                      placeholder="Hi! I would love to swap my item for yours..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                    />

                    <div className="text-end mt-1">
                      <small className="text-muted">
                        {message.length} characters
                      </small>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-success w-100 py-2"
                    disabled={offerableClothes.length === 0}
                  >
                    Send Swap Request
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SwapRequest;
s