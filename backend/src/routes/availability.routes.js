import { Router } from "express";
import * as availCtrl from "../controllers/availability.controller.js";
import { requireAuth, requireHospitalScope } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import {
  bedUpdateSchema,
  createDoctorSchema,
  equipmentUpdateSchema,
  updateDoctorSchema,
} from "../validators/schemas.js";

export const bedsRouter = Router();
bedsRouter.get("/:hospitalId", availCtrl.getBeds);
bedsRouter.patch(
  "/:hospitalId",
  requireAuth,
  requireHospitalScope("hospitalId", "beds"),
  validateBody(bedUpdateSchema),
  availCtrl.updateBeds,
);

export const equipmentRouter = Router();
equipmentRouter.get("/:hospitalId", availCtrl.getEquipment);
equipmentRouter.patch(
  "/:hospitalId",
  requireAuth,
  requireHospitalScope("hospitalId", "equipment"),
  validateBody(equipmentUpdateSchema),
  availCtrl.updateEquipment,
);

export const doctorsRouter = Router();
doctorsRouter.get("/:hospitalId", availCtrl.listDoctors);
doctorsRouter.post(
  "/",
  requireAuth,
  requireHospitalScope("hospital_id", "doctors"),
  validateBody(createDoctorSchema),
  availCtrl.createDoctor,
);
doctorsRouter.patch(
  "/:id",
  requireAuth,
  requireHospitalScope("hospital_id", "doctors"),
  validateBody(updateDoctorSchema),
  availCtrl.updateDoctor,
);
