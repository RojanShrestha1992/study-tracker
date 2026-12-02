import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import subjectRoutes from "./routes/subjectRoutes.js";
import chapterRoutes from "./routes/chapterRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import sessionRoutes from "./routes/sessionRoutes.js";
import badgeRoutes from "./routes/badgeRoutes.js";
import leaderboardRoutes from "./routes/leaderboardRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import groupRoutes from "./routes/groupRoutes.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import { getIo } from "./config/socket.js";
import syllabusRoutes from "./routes/syllabusRoutes.js"; // Import the syllabus routes

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const app = express();

const configuredOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const normalizeOrigin = (origin) => origin?.replace(/\/$/, "");
const allowedOrigins = new Set(
  configuredOrigins.flatMap((origin) => [origin, normalizeOrigin(origin)]),
);

// Allow the frontend app to call this API from the configured origin.
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }

      const normalizedOrigin = normalizeOrigin(origin);
      callback(
        null,
        allowedOrigins.has(normalizedOrigin) || allowedOrigins.has(origin),
      );
    },
    credentials: true,
  }),
);

// Parse cookies so we can read the JWT cookie
app.use(cookieParser());

// Parse incoming JSON request bodies into req.body.
app.use(express.json());
app.use("/uploads", express.static(path.join(currentDir, "..", "uploads")));

app.use((req, _res, next) => {
  req.io = getIo();
  next();
});

// Simple health check endpoint for quick server status testing.
app.get("/", (_req, res) => {
  res.json({ message: "StudyMitra API is running" });
});

// Simple health check endpoint for quick server status testing.
app.get("/api/health", (_req, res) => {
  res.json({ message: "API is healthy" });
});

// Authentication routes for the frontend forms.
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/users", userRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/chapters", chapterRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/badges", badgeRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/groups", groupRoutes);

// Register API
app.use("/api/syllabus", syllabusRoutes);
// If no route matched, create a 404 error.
app.use(notFound);

// Final centralized error formatter for all thrown/forwarded errors.
app.use(errorHandler);

export default app;
