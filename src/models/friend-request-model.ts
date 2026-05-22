/**
 * FriendRequest Model Module
 *
 * Defines the Mongoose schema and model for friend request documents.
 * A friend request represents a directional relationship between two users,
 * tracking the invitation status (pending, accepted, or rejected).
 */

import { Schema, model, Document, Model, Types } from "mongoose";

/**
 * Interface representing a FriendRequest document in MongoDB.
 * Extends Mongoose Document to include standard document properties (_id, etc.).
 */
export interface IFriendRequest extends Document {
  _id: Types.ObjectId;
  senderId: Types.ObjectId;
  receiverId: Types.ObjectId;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: Date;
  updatedAt: Date;
}

const friendRequestSchema = new Schema<IFriendRequest>(
  {
    // Reference to the user who initiated the friend request
    senderId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Reference to the user who receives the friend request
    receiverId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Tracks the lifecycle of the request: PENDING → ACCEPTED or REJECTED
    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "REJECTED"],
      default: "PENDING",
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt fields
  }
);

// Compound unique index prevents duplicate friend requests between the same pair of users
friendRequestSchema.index({ senderId: 1, receiverId: 1 }, { unique: true });

/**
 * Mongoose model for the FriendRequest collection.
 * Provides CRUD operations for friend request documents.
 */
export const FriendRequest: Model<IFriendRequest> = model<IFriendRequest>(
  "FriendRequest",
  friendRequestSchema
);
