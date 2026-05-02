import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import businessRouter from "./business";
import listingsRouter from "./listings";
import claimsRouter from "./claims";
import reviewsRouter from "./reviews";
import paymentsRouter from "./payments";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(businessRouter);
router.use(listingsRouter);
router.use(claimsRouter);
router.use(reviewsRouter);
router.use(paymentsRouter);
router.use(adminRouter);

export default router;
