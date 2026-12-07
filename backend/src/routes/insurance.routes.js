import { Router } from "express";
import * as insCtrl from "../controllers/insurance.controller.js";

const router = Router();

router.get("/providers", insCtrl.listProviders);
router.get("/hospitals", insCtrl.listHospitalsByInsurance);
router.get("/hospitals/:hospitalId", insCtrl.getHospitalInsurance);

export default router;
