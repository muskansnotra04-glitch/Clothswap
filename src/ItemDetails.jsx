
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const demoClothes = [
  {
    id: "demo-1",
    name: "Classic White T-Shirt",
    category: "T-Shirts",
    size: "M",
    condition: "Like New",
    brand: "H&M",
    location: "Ludhiana",
    value: "₹700",
    emoji: "👕",
  },
  {
    id: "demo-2",
    name: "Blue Denim Jeans",
    category: "Jeans",
    size: "32",
    condition: "Good",
    brand: "Levi's",
    location: "Chandigarh",
    value: "₹1,200",
    emoji: "👖",
  },
  {
    id: "demo-3",
    name: "Winter Jacket",
    category: "Jackets",
    size: "L",
    condition: "Like New",
    brand: "Zara",
    location: "Delhi",
    value: "₹1,800",
    emoji: "🧥",
  },
  {
    id: "demo-4",
    name: "Floral Summer Dress",
    category: "Dresses",
    size: "S",
    condition: "Good",
    brand: "Westside",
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

const getItemId = (item) =>
  String(item._id || item.id || "");

const getImageUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;
};

function ItemDetails() {
  const { id } = useParams();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const loadItem = async () => {
      try {
        const response = await fetch(`${API_URL}/api/clothes`);

        if (!response.ok) {
          throw new Error("Unable to load clothing from server.");
        }

        const data = await response.json();

        const mongoClothes = Array.isArray(data)
          ? data
          : data.items || data.clothes || [];

        const formattedMongoClothes = mongoClothes.map(
          (clothing) => ({
            ...clothing,
            id: getItemId(clothing),
            name: clothing.name || clothing.title || "Untitled Clothing",
          })
        );

        let allSavedItems = [
          ...formattedMongoClothes,
          ...readArray("clothswapItems"),
        ];

        Object.keys(localStorage).forEach((key) => {
          if (key.startsWith("clothswapItems_")) {
            allSavedItems.push(...readArray(key));
          }
        });

        const uniqueItems = Array.from(
          new Map(
            allSavedItems.map((clothing, index) => [
              getItemId(clothing) || `saved-${index}`,
              clothing,
            ])
          ).values()
        );

        const foundItem = [
          ...uniqueItems,
          ...demoClothes,
        ].find(
          (clothing) => getItemId(clothing) === String(id)
        );

        setItem(foundItem || null);
        setLoadError("");

      } catch (error) {
        console.error("Could not load clothing details:", error);

        const localItems = [
          ...readArray("clothswapItems"),
        ];

        Object.keys(localStorage).forEach((key) => {
          if (key.startsWith("clothswapItems_")) {
            localItems.push(...readArray(key));
          }
        });

        const uniqueItems = Array.from(
          new Map(
            localItems.map((clothing, index) => [
              getItemId(clothing) || `saved-${index}`,
              clothing,
            ])
          ).values()
        );

        const foundItem = [
          ...uniqueItems,
          ...demoClothes,
        ].find(
          (clothing) => getItemId(clothing) === String(id)
        );

        setItem(foundItem || null);

        setLoadError(
          "Could not connect to the server. Showing previously saved details if available."
        );
      } finally {
        setLoading(false);
      }
    };

    loadItem();
  }, [id]);

  if (loading) {
    return (
      <div className="container min-vh-100 d-flex flex-column align-items-center justify-content-center">
        <div className="spinner-border text-success" role="status" />
        <p className="text-muted mt-3">
          Loading clothing details...
        </p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="container py-5 text-center">
        {loadError && (
          <div className="alert alert-warning">
            {loadError}
          </div>
        )}

        <h2>Clothing item not found.</h2>

        <p className="text-muted">
          This item may no longer be available.
        </p>

        <Link to="/browse" className="btn btn-success mt-3">
          Back to Browse
        </Link>
      </div>
    );
  }

  const formattedItem = {
    ...item,
    id: getItemId(item),
    name: item.name || item.title || "Untitled Clothing",
    category: item.category || "Clothing",
    size: item.size || "Not specified",
    condition: item.condition || "Not specified",
    brand: item.brand || "Not specified",
    location: item.location || "Not specified",
    value: item.value || "Value not set",
    emoji: item.emoji || "👕",
  };

  const imagePath =
    formattedItem.image ||
    formattedItem.imageUrl ||
    formattedItem.imagePath ||
    formattedItem.photo ||
    "";

  const imageUrl = getImageUrl(imagePath);

  return (
    <div className="bg-light min-vh-100">
      <div className="container py-5">

        <Link to="/browse" className="btn btn-outline-success mb-4">
          ← Back to Browse
        </Link>

        {loadError && (
          <div className="alert alert-warning">
            {loadError}
          </div>
        )}

        <div className="row g-5">

          <div className="col-md-6">
            <div
              className="bg-body-secondary rounded-4 d-flex align-items-center justify-content-center overflow-hidden"
              style={{ height: "500px" }}
            >
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={formattedItem.name}
                  className="w-100 h-100"
                  style={{ objectFit: "contain" }}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div style={{ fontSize: "150px" }}>
                  {formattedItem.emoji}
                </div>
              )}
            </div>
          </div>

          <div className="col-md-6">

            <p className="text-success fw-semibold">
              {formattedItem.category}
            </p>

            <h1 className="fw-bold mb-3">
              {formattedItem.name}
            </h1>

            <p className="text-muted mb-4">
              This clothing item is available for swapping.
              Check the details below before sending a swap request.
            </p>

            <div className="card border-0 shadow-sm p-4 mb-4">
              <div className="row g-3">

                <div className="col-6">
                  <small className="text-muted">Size</small>
                  <p className="fw-semibold mb-0">
                    {formattedItem.size}
                  </p>
                </div>

                <div className="col-6">
                  <small className="text-muted">Condition</small>
                  <p className="fw-semibold mb-0">
                    {formattedItem.condition}
                  </p>
                </div>

                <div className="col-6">
                  <small className="text-muted">Brand</small>
                  <p className="fw-semibold mb-0">
                    {formattedItem.brand}
                  </p>
                </div>

                <div className="col-6">
                  <small className="text-muted">Location</small>
                  <p className="fw-semibold mb-0">
                    {formattedItem.location}
                  </p>
                </div>

                {formattedItem.ownerName && (
                  <div className="col-12">
                    <small className="text-muted">Listed By</small>
                    <p className="fw-semibold mb-0">
                      {formattedItem.ownerName}
                    </p>
                  </div>
                )}

                {formattedItem.description && (
                  <div className="col-12">
                    <small className="text-muted">Description</small>
                    <p className="mb-0">
                      {formattedItem.description}
                    </p>
                  </div>
                )}

              </div>
            </div>

            <div className="mb-4">
              <p className="text-muted mb-1">
                Estimated Swap Value
              </p>

              <h3 className="fw-bold">
                {formattedItem.value}
              </h3>
            </div>

            <Link
              to={`/swap-request?itemId=${encodeURIComponent(
                String(formattedItem.id)
              )}`}
              className="btn btn-success btn-lg w-100"
            >
              Request Swap
            </Link>

          </div>
        </div>
      </div>
    </div>
  );
}

export default ItemDetails;
