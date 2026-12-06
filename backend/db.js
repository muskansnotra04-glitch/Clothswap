
import mongoose from "mongoose";
import dns from "node:dns";

// DNS issue fix
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Connected Successfully!");

  } catch (error) {
    console.error("MongoDB Connection Failed:", error.message);

    // Detailed server error
    if (error.reason?.servers) {
      for (const [address, server] of error.reason.servers) {
        console.log("\nServer:", address);

        console.log(
          "Error:",
          server.error?.message || "No detailed error"
        );
      }
    }

    process.exit(1);
  }
};

export default connectDB;
