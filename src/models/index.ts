/**
 * Models Barrel Export
 *
 * Central re-export point for all Mongoose models used in the Social Network API.
 * Allows consumers to import models from a single path rather than individual files.
 */

export { User, IUser } from "./user-model";
export { FriendRequest, IFriendRequest } from "./friend-request-model";
