import { Router } from "express";
import * as hospCtrl from "../controllers/hospitals.controller.js";
import { validateQuery } from "../middleware/validate.js";
import { nearbyHospitalsQuerySchema } from "../validators/schemas.js";

const router = Router();

router.get("/nearby", validateQuery(nearbyHospitalsQuerySchema), hospCtrl.getNearbyHospitals);
router.get("/", hospCtrl.listHospitals);
router.get("/:id", hospCtrl.getHospitalById);
router.get("/:id/availability", hospCtrl.getHospitalAvailability);

export default router;
