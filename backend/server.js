
import express from "express";
import dotenv from "dotenv";
import connectDB from "./db.js";
import User from "./models/User.js";
import Clothing from "./models/Clothing.js";
import ChatMessage from "./models/ChatMessage.js";
import cors from "cors";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// File and folder setup
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadsDir = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(uploadsDir));

// Multer image storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },

  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() +
      "-" +
      Math.round(Math.random() * 1e9) +
      path.extname(file.originalname).toLowerCase();

    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPG, PNG and WEBP images are allowed."));
    }
  },
});

// Home route
app.get("/", (req, res) => {
  res.send("ClothSwap Backend is Running!");
});

// REGISTER API
app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please fill all fields.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Email already registered.",
      });
    }

    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
    });

    res.status(201).json({
      success: true,
      message: "Registration successful!",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
      },
    });
  } catch (error) {
    console.error("Registration Error:", error);

    res.status(500).json({
      success: false,
      message: "Registration failed.",
    });
  }
});

// LOGIN API
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please enter email and password.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isPasswordCorrect = await user.comparePassword(password);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Login successful!",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Login Error:", error);

    res.status(500).json({
      success: false,
      message: "Login failed.",
    });
  }
});

// ADD CLOTHING WITH IMAGE
app.post(
  "/api/clothes",
  upload.single("image"),
  async (req, res) => {
    try {
      const {
        title,
        name,
        category,
        brand,
        size,
        condition,
        value,
        location,
        description,
        emoji,
        ownerId,
        ownerName,
        ownerEmail,
      } = req.body;

      if (!ownerId || !category || !(title || name)) {
        return res.status(400).json({
          success: false,
          message: "Title, category and owner are required.",
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please upload a clothing image.",
        });
      }

      const newClothing = await Clothing.create({
        title: title || name,
        name: name || title,
        category,
        brand,
        size,
        condition,
        value,
        location,
        description,
        emoji,
        image: `/uploads/${req.file.filename}`,
        ownerId: String(ownerId),
        ownerName,
        ownerEmail: ownerEmail?.toLowerCase(),
      });

      res.status(201).json({
        success: true,
        message: "Clothing added successfully!",
        item: newClothing,
      });
    } catch (error) {
      console.error("Add Clothing Error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to add clothing.",
      });
    }
  }
);

// GET ALL CLOTHES
app.get("/api/clothes", async (req, res) => {
  try {
    const clothes = await Clothing.find().sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: clothes.length,
      clothes,
    });
  } catch (error) {
    console.error("Fetch Clothes Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch clothes.",
    });
  }
});

// GET CLOTHES OF ONE USER
app.get("/api/clothes/user/:ownerId", async (req, res) => {
  try {
    const clothes = await Clothing.find({
      ownerId: String(req.params.ownerId),
    }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: clothes.length,
      clothes,
    });
  } catch (error) {
    console.error("User Clothes Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch your clothes.",
    });
  }
});

// GET MESSAGES
app.get("/api/messages/:requestId", async (req, res) => {
  try {
    const messages = await ChatMessage.find({
      requestId: String(req.params.requestId),
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      messages,
    });
  } catch (error) {
    console.error("Load messages error:", error);

    res.status(500).json({
      success: false,
      message: "Could not load messages.",
    });
  }
});

// SEND MESSAGE
app.post("/api/messages", async (req, res) => {
  try {
    const { requestId, senderId, senderName, text } = req.body;

    if (!requestId || !senderId || !text?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Required message details are missing.",
      });
    }

    const newMessage = await ChatMessage.create({
      requestId: String(requestId),
      senderId: String(senderId),
      senderName: senderName || "Member",
      text: text.trim(),
    });

    res.status(201).json({
      success: true,
      message: newMessage,
    });
  } catch (error) {
    console.error("Send message error:", error);

    res.status(500).json({
      success: false,
      message: "Could not send message.",
    });
  }
});

// GET USER PROFILE
app.get("/api/profile/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    res.json({
      success: true,
      profile: {
        id: user._id,
        name: user.name,
        email: user.email,
        location: user.location || "",
        phone: user.phone || "",
        bio: user.bio || "",
      },
    });
  } catch (error) {
    console.error("Profile fetch error:", error);

    res.status(500).json({
      success: false,
      message: "Could not load profile.",
    });
  }
});

// UPDATE USER PROFILE
app.put("/api/profile/:id", async (req, res) => {
  try {
    const { name, email, location, phone, bio } = req.body;

    if (!name?.trim() || !email?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name and email are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.params.id },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    user.name = name.trim();
    user.email = normalizedEmail;
    user.location = location || "";
    user.phone = phone || "";
    user.bio = bio || "";

    await user.save();

    res.json({
      success: true,
      message: "Profile updated successfully!",
      profile: {
        id: user._id,
        name: user.name,
        email: user.email,
        location: user.location,
        phone: user.phone,
        bio: user.bio,
      },
    });
  } catch (error) {
    console.error("Profile update error:", error);

    res.status(500).json({
      success: false,
      message: "Could not update profile.",
    });
  }
});

// MULTER ERROR HANDLER
app.use((error, req, res, next) => {
  console.error("Upload Error:", error);

  if (error instanceof multer.MulterError) {
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "Image must be smaller than 5 MB."
        : error.message;

    return res.status(400).json({
      success: false,
      message,
    });
  }

  if (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Image upload failed.",
    });
  }

  next();
});

// START SERVER
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(
        `ClothSwap server running on http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
