
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function AddClothing() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: "",
    category: "",
    brand: "",
    size: "",
    condition: "",
    value: "",
    location: "",
    description: "",
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("Please select a JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Image size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (!imageFile) {
      alert("Please upload a clothing photo.");
      return;
    }

    try {
      const loggedInUser = JSON.parse(
        localStorage.getItem("clothswapUser") || "null"
      );

      if (!loggedInUser) {
        alert("Please login first to add clothing.");
        navigate("/login");
        return;
      }

      const ownerId = String(
        loggedInUser.id || loggedInUser.email || ""
      );

      if (!ownerId) {
        alert("User account could not be identified. Please login again.");
        return;
      }

      setLoading(true);

      const clothingData = new FormData();

      Object.entries(formData).forEach(([key, value]) => {
        clothingData.append(key, value);
      });

      clothingData.set("name", formData.title);
      clothingData.set(
        "value",
        formData.value ? `₹${formData.value}` : "Value not set"
      );

      clothingData.append("ownerId", ownerId);
      clothingData.append("ownerName", loggedInUser.name || "");
      clothingData.append("ownerEmail", loggedInUser.email || "");
      clothingData.append("emoji", "👕");
      clothingData.append("image", imageFile);

      const response = await fetch(`${API_URL}/api/clothes`, {
        method: "POST",
        body: clothingData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save clothing.");
      }

      const savedClothing = {
        ...data.item,
        id: String(data.item._id),
        name: data.item.name || data.item.title,
      };

      const storageKey = `clothswapItems_${ownerId.toLowerCase()}`;

      const existingClothes = JSON.parse(
        localStorage.getItem(storageKey) || "[]"
      );

      const updatedClothes = [
        ...existingClothes.filter(
          (item) => String(item.id) !== savedClothing.id
        ),
        savedClothing,
      ];

      localStorage.setItem(
        storageKey,
        JSON.stringify(updatedClothes)
      );

      alert("Clothing added successfully!");
      navigate("/dashboard");

    } catch (error) {
      console.error("Add Clothing Error:", error);

      alert(
        error.message ||
        "Unable to connect to server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-light min-vh-100 py-5">
      <div className="container">

        <Link to="/dashboard" className="btn btn-outline-success mb-4">
          ← Back to Dashboard
        </Link>

        <div className="row justify-content-center">
          <div className="col-12 col-lg-8">

            <div className="card border-0 shadow-sm rounded-4">
              <div className="card-body p-4 p-md-5">

                <p className="text-success fw-bold small mb-2">
                  CLOTHSWAP WARDROBE
                </p>

                <h2 className="fw-bold mb-2">
                  Add Your Clothing
                </h2>

                <p className="text-secondary mb-4">
                  Give your pre-loved clothes a new beginning.
                  Add the details and photo of your item.
                </p>

                <form onSubmit={handleSubmit}>

                  <div className="mb-4">
                    <label className="form-label fw-semibold">
                      Product Photo *
                    </label>

                    <div
                      className="border rounded-4 p-3 text-center"
                      style={{ backgroundColor: "#f8faf7" }}
                    >
                      {imagePreview ? (
                        <img
                          src={imagePreview}
                          alt="Clothing preview"
                          className="img-fluid rounded-3 mb-3"
                          style={{
                            maxHeight: "260px",
                            maxWidth: "100%",
                            objectFit: "contain",
                          }}
                        />
                      ) : (
                        <div className="py-4">
                          <div style={{ fontSize: "48px" }}>📷</div>
                          <p className="text-muted mb-0 mt-2">
                            Select a photo of your clothing
                          </p>
                        </div>
                      )}

                      <input
                        type="file"
                        className="form-control"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageChange}
                        required
                      />

                      <small className="text-muted d-block mt-2">
                        JPG, PNG or WEBP · Maximum 5 MB
                      </small>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Clothing Name *
                    </label>

                    <input
                      type="text"
                      name="title"
                      className="form-control"
                      placeholder="e.g. Blue Denim Jacket"
                      value={formData.title}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="row">

                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-semibold">
                        Category *
                      </label>

                      <select
                        name="category"
                        className="form-select"
                        value={formData.category}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Choose category</option>
                        <option value="Shirts">Shirts</option>
                        <option value="T-shirts">T-shirts</option>
                        <option value="Jeans">Jeans</option>
                        <option value="Dresses">Dresses</option>
                        <option value="Jackets">Jackets</option>
                        <option value="Shoes">Shoes</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-semibold">
                        Brand
                      </label>

                      <input
                        type="text"
                        name="brand"
                        className="form-control"
                        placeholder="e.g. H&M"
                        value={formData.brand}
                        onChange={handleChange}
                      />
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-semibold">
                        Size *
                      </label>

                      <select
                        name="size"
                        className="form-select"
                        value={formData.size}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Choose size</option>
                        <option value="XS">XS</option>
                        <option value="S">S</option>
                        <option value="M">M</option>
                        <option value="L">L</option>
                        <option value="XL">XL</option>
                        <option value="Free Size">Free Size</option>
                      </select>
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-semibold">
                        Condition *
                      </label>

                      <select
                        name="condition"
                        className="form-select"
                        value={formData.condition}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Choose condition</option>
                        <option value="Brand New">Brand New</option>
                        <option value="Like New">Like New</option>
                        <option value="Good">Good</option>
                        <option value="Fair">Fair</option>
                      </select>
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-semibold">
                        Amount (₹)
                      </label>

                      <div className="input-group">
                        <span className="input-group-text">₹</span>

                        <input
                          type="number"
                          name="value"
                          className="form-control"
                          placeholder="Enter amount"
                          min="0"
                          step="1"
                          value={formData.value}
                          onChange={handleChange}
                        />
                      </div>

                      <small className="text-muted">
                        Enter only numbers, e.g. 700.
                      </small>
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-semibold">
                        Your Location *
                      </label>

                      <input
                        type="text"
                        name="location"
                        className="form-control"
                        placeholder="e.g. Ludhiana"
                        value={formData.location}
                        onChange={handleChange}
                        required
                      />
                    </div>

                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Description
                    </label>

                    <textarea
                      name="description"
                      className="form-control"
                      rows="4"
                      placeholder="Describe the item, its color, fit and any details..."
                      value={formData.description}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="d-flex flex-wrap gap-2 mt-4">

                    <button
                      type="submit"
                      className="btn btn-success px-4 py-2"
                      disabled={loading}
                    >
                      {loading ? "Saving..." : "Save Clothing"}
                    </button>

                    <Link
                      to="/dashboard"
                      className="btn btn-outline-secondary px-4 py-2"
                    >
                      Cancel
                    </Link>

                  </div>

                </form>

              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}

export default AddClothing;
