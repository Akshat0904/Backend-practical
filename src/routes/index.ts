/**
 * Route aggregation module.
 *
 * Combines all route sub-modules into a single router that is
 * mounted by the Express application. Adding new route groups
 * only requires importing and mounting them here.
 */
import { Router } from "express";
import authRoutes from "./auth-routes";
import friendRoutes from "./friend-routes";

const router = Router();

router.use(authRoutes);
router.use(friendRoutes);

export default router;
