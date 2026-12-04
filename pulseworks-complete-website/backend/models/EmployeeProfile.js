import mongoose from "mongoose";
import { employees } from "./constants.js";
import { createSchemaOptions } from "./schemaOptions.js";

const employeeProfileSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, select: false },
  name: { type: String, required: true, enum: employees },
  photo: {
    folder: { type: String, required: true, trim: true },
    publicId: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
  },
}, createSchemaOptions());

employeeProfileSchema.index({ owner: 1, name: 1 }, { unique: true });

export default mongoose.model("EmployeeProfile", employeeProfileSchema);
