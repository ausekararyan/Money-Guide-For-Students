import { Router, type IRouter } from "express";
import healthRouter from "./health";
import coachRouter from "./coach";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(coachRouter);
router.use(adminRouter);

export default router;
