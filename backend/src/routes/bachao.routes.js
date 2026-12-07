import { Router } from "express";
import * as bachaoCtrl from "../controllers/bachao.controller.js";
import { validateBody } from "../middleware/validate.js";
import { bachaoChatSchema } from "../validators/schemas.js";

const router = Router();

router.post("/chat", validateBody(bachaoChatSchema), bachaoCtrl.chatWithBachao);

export default router;
