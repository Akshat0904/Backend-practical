/**
 * Friend routes module.
 *
 * Defines all friend-related endpoints. Every route in this module
 * requires authentication, enforced by the authenticate middleware
 * applied to each handler.
 */
import { Router } from "express";
import { authenticate } from "../middleware/auth-middleware";
import * as friendController from "../controllers/friend-controller";

const router = Router();

router.post("/friend", authenticate, friendController.sendFriendRequest);
router.put("/friends-request/:id", authenticate, friendController.respondToFriendRequest);
router.get("/friends", authenticate, friendController.listFriends);
router.get("/friends-request", authenticate, friendController.listIncomingRequests);

export default router;
