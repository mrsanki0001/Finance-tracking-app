import { Router, type IRouter } from "express";
import healthRouter from "./health";
import profileRouter from "./profile";
import expensesRouter from "./expenses";
import subscriptionsRouter from "./subscriptions";
import paymentsRouter from "./payments";

const router: IRouter = Router();

router.use(healthRouter);
router.use(profileRouter);
router.use(expensesRouter);
router.use(subscriptionsRouter);
router.use(paymentsRouter);

export default router;
