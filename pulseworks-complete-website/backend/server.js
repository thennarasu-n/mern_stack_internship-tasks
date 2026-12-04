import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import mongoose from "mongoose";
import RaceProject from "./models/RaceProject.js";
import Task from "./models/Task.js";
import Team from "./models/Team.js";
import authRouter from "./routes/auth.js";
import createResourceRouter from "./routes/resourceRouter.js";
import employeeRouter from "./routes/employees.js";
import raceRouter from "./routes/race.js";
import taskRouter from "./routes/tasks.js";
import { assertJwtSecret, requireAuth } from "./security/tokens.js";
import { getCloudinaryConfig, validateProjectImage } from "./services/cloudinary.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 5000);
const frontendOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (process.env.NODE_ENV !== "production") {
  frontendOrigins.push(
    "http://localhost:5174",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
  );
}

app.use(cors({
  origin: (origin, callback) => callback(null, !origin || frontendOrigins.includes(origin)),
  credentials: true,
}));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_request, response) => {
  response.json({
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});
app.use("/api/auth", authRouter);
app.use("/api/tasks", requireAuth, taskRouter);
app.use("/api/employees", requireAuth, employeeRouter);
app.use(
  "/api/teams",
  requireAuth,
  createResourceRouter(Team, {
    resourceName: "Team",
    afterUpdate: async (updatedTeam, previousTeam, request) => {
      if (previousTeam.name !== updatedTeam.name) {
        await Task.updateMany(
          { owner: request.user._id, team: previousTeam.name },
          { $set: { team: updatedTeam.name } },
        );
      }
    },
  }),
);
app.use(
  "/api/projects",
  requireAuth,
  createResourceRouter(RaceProject, {
    resourceName: "Project",
    beforeSave: (payload, request, existingProject) => {
      if (!Object.hasOwn(payload, "image") && existingProject?.image?.url) {
        return null;
      }
      if (!payload.image) return null;

      const config = getCloudinaryConfig();
      if (!config) {
        return { status: 503, message: "Cloudinary is not configured on the API server." };
      }
      const message = validateProjectImage(payload.image, request.user.id, config.cloudName);
      return message ? { status: 400, message } : null;
    },
  }),
);
app.use("/api", requireAuth, raceRouter);

app.use((_request, response) => {
  response.status(404).json({ message: "API endpoint not found." });
});

app.use((error, _request, response, next) => {
  if (response.headersSent) return next(error);

  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    return response.status(400).json({ message: error.message });
  }
  if (error.code === 11000) {
    return response.status(409).json({ message: "An account or record with that value already exists." });
  }
  if (error.type === "entity.parse.failed") {
    return response.status(400).json({ message: "Request body must contain valid JSON." });
  }

  console.error(error);
  return response.status(500).json({ message: "Internal server error." });
});

async function startServer() {
  assertJwtSecret();
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required. Copy .env.example to .env and configure MongoDB.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  app.listen(port, () => {
    console.log(`Fastline API listening on http://localhost:${port}`);
  });
}

startServer().catch((error) => {
  console.error("Unable to start the API:", error.message);
  process.exitCode = 1;
});
