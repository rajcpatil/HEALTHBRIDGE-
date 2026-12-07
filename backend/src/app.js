import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env, isSupabaseConfigured } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import authRoutes from "./routes/auth.routes.js";
import hospitalsRoutes from "./routes/hospitals.routes.js";
import { bedsRouter, doctorsRouter, equipmentRouter } from "./routes/availability.routes.js";
import insuranceRoutes from "./routes/insurance.routes.js";
import ambulancesRoutes from "./routes/ambulances.routes.js";
import emergencyRoutes from "./routes/emergency.routes.js";
import bachaoRoutes from "./routes/bachao.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import { ok } from "./utils/response.js";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      const normalized = origin ? origin.replace(/\/+$/, "") : "";
      const isVercelPreview =
        /^https:\/\/healthbridge-zahp(?:-[a-z0-9-]+)?\.vercel\.app$/i.test(normalized);
      if (
        !origin ||
        env.corsOrigins.includes("*") ||
        env.corsOrigins.includes(normalized) ||
        isVercelPreview
      ) {
        return callback(null, true);
      }
      const err = new Error(`Not allowed by CORS: ${origin}`);
      err.statusCode = 403;
      return callback(err);
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);

app.get("/api/health", (_req, res) => {
  return ok(res, {
    service: "healthbridge-backend",
    status: "healthy",
    supabase_configured: isSupabaseConfigured(),
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/hospitals", hospitalsRoutes);
app.use("/api/beds", bedsRouter);
app.use("/api/equipment", equipmentRouter);
app.use("/api/doctors", doctorsRouter);
app.use("/api/insurance", insuranceRoutes);
app.use("/api/ambulances", ambulancesRoutes);
app.use("/api/emergency-requests", emergencyRoutes);
app.use("/api/bachao", bachaoRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
