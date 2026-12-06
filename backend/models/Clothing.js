
import mongoose from "mongoose";

const clothingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    name: {
      type: String,
      trim: true,
    },

    category: {
      type: String,
      required: true,
    },

    brand: {
      type: String,
      default: "",
    },

    size: {
      type: String,
      default: "",
    },

    condition: {
      type: String,
      default: "",
    },

    value: {
      type: String,
      default: "Value not set",
    },

    location: {
      type: String,
      default: "",
    },

    description: {
      type: String,
      default: "",
    },

    image: {
      type: String,
      default: "",
    },

    emoji: {
      type: String,
      default: "👕",
    },

    ownerId: {
      type: String,
      required: true,
    },

    ownerName: {
      type: String,
      default: "",
    },

    ownerEmail: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

const Clothing = mongoose.model("Clothing", clothingSchema);

export default Clothing;
