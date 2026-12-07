import { fail } from "../utils/response.js";

export function notFoundHandler(req, res) {
  return fail(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

export function errorHandler(err, _req, res, _next) {
  console.error("[HealthBridge API Error]", err);
  const status = err.statusCode || err.status || 500;
  const message =
    status >= 500 ? "Internal server error." : err.message || "Request failed.";
  return fail(res, message, status);
}
