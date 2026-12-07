import { Router } from "express";
import * as ambCtrl from "../controllers/ambulances.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { ambulanceUpdateSchema } from "../validators/schemas.js";

const router = Router();

router.get("/nearby", ambCtrl.getNearbyAmbulances);
router.get("/:id", ambCtrl.getAmbulanceById);
router.patch(
  "/:id/availability",
  requireAuth,
  requireRole("Hospital Administrator", "Hospital Staff", "Platform Administrator"),
  validateBody(ambulanceUpdateSchema),
  ambCtrl.updateAmbulanceAvailability,
);

export default router;
