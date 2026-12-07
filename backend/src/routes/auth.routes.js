import { Router } from "express";
import * as authCtrl from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { loginSchema, registerSchema } from "../validators/schemas.js";

const router = Router();

router.post("/register", validateBody(registerSchema), authCtrl.register);
router.post("/login", validateBody(loginSchema), authCtrl.login);
router.post("/logout", requireAuth, authCtrl.logout);
router.get("/me", requireAuth, authCtrl.me);

export default router;
