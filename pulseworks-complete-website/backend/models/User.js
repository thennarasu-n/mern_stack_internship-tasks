import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    unique: true,
  },
  passwordHash: { type: String, required: true, select: false },
}, createSchemaOptions());

export default mongoose.model("User", userSchema);
