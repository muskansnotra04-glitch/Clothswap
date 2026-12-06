
import mongoose from "mongoose";

const swapRequestSchema = new mongoose.Schema(
  {
    requesterId: {
      type: String,
      required: true,
    },
    requesterKey: {
      type: String,
      required: true,
    },
    requesterName: {
      type: String,
      default: "ClothSwap Member",
    },
    requesterEmail: {
      type: String,
      default: "",
    },

    ownerId: {
      type: String,
      required: true,
    },
    ownerKey: {
      type: String,
      required: true,
    },
    ownerName: {
      type: String,
      default: "ClothSwap Member",
    },
    ownerEmail: {
      type: String,
      default: "",
    },

    requestedItem: {
      id: { type: String, required: true },
      name: { type: String, required: true },
      value: { type: String, default: "" },
      location: { type: String, default: "" },
    },

    offeredItem: {
      id: { type: String, required: true },
      name: { type: String, required: true },
      value: { type: String, default: "" },
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["Pending", "Accepted", "Rejected"],
      default: "Pending",
    },
  },
  { timestamps: true }
);

const SwapRequest = mongoose.model(
  "SwapRequest",
  swapRequestSchema
);

export default SwapRequest;
