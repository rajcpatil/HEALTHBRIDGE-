import { Router } from "express";
import * as emCtrl from "../controllers/emergency.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { emergencyRequestSchema } from "../validators/schemas.js";

const router = Router();

router.post("/", requireAuth, validateBody(emergencyRequestSchema), emCtrl.createEmergencyRequest);
router.get("/", requireAuth, emCtrl.listEmergencyRequests);
router.get("/:id", requireAuth, emCtrl.getEmergencyRequestById);

export default router;
