import { Router } from "express";
import * as adminCtrl from "../controllers/admin.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { verifyHospitalSchema } from "../validators/schemas.js";

const router = Router();

router.get(
  "/dashboard",
  requireAuth,
  requireRole("Hospital Administrator", "Hospital Staff", "Platform Administrator"),
  adminCtrl.getAdminDashboard,
);
router.get(
  "/hospitals",
  requireAuth,
  requireRole("Platform Administrator"),
  adminCtrl.listAdminHospitals,
);
router.patch(
  "/hospitals/:id/verify",
  requireAuth,
  requireRole("Platform Administrator"),
  validateBody(verifyHospitalSchema),
  adminCtrl.verifyHospital,
);

export default router;
