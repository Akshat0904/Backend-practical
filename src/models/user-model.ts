/**
 * User Model Module
 *
 * Defines the Mongoose schema and model for User documents in the MongoDB
 * users collection. Handles user data persistence for the authentication
 * and friend request features of the Social Network API.
 */

import { Schema, model, Document, Model, Types } from "mongoose";

/**
 * Represents a User document in MongoDB.
 * Extends Mongoose's Document interface to include standard document methods
 * alongside the application-specific user fields.
 */
export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
}

// Schema enforces data integrity constraints at the database level
const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true, // Every user must have a display name
      maxlength: 100, // Matches the original VARCHAR(100) constraint
    },
    email: {
      type: String,
      required: true, // Email is mandatory for authentication
      unique: true, // Prevents duplicate registrations with the same email
      maxlength: 255, // Matches the original VARCHAR(255) constraint
    },
    password: {
      type: String,
      required: true, // Stored as a bcrypt hash
      maxlength: 255, // Accommodates bcrypt hash output length
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt fields
  }
);

/**
 * Compiled Mongoose model for User documents.
 * Provides the interface for all CRUD operations on the users collection.
 */
export const User: Model<IUser> = model<IUser>("User", userSchema);
