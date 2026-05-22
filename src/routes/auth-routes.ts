/**
 * Authentication routes module.
 *
 * Defines the public (unauthenticated) endpoints for user registration
 * and login. These routes are mounted without auth middleware since
 * they are the entry points for obtaining credentials.
 */
import { Router } from "express";
import * as authController from "../controllers/auth-controller";

const router = Router();

router.post("/register", authController.register);
router.post("/login", authController.login);

export default router;
