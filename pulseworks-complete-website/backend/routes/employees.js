import { Router } from "express";
import EmployeeProfile from "../models/EmployeeProfile.js";
import { employees } from "../models/constants.js";
import { getCloudinaryConfig, validateEmployeePhoto } from "../services/cloudinary.js";

const router = Router();

router.get("/", async (request, response) => {
  const profiles = await EmployeeProfile.find({ owner: request.user._id });
  const profilesByName = new Map(profiles.map((profile) => [profile.name, profile]));
  return response.json({
    data: employees.map((name) => ({
      name,
      photo: profilesByName.get(name)?.photo ?? null,
    })),
  });
});

router.put("/:name/profile-photo", async (request, response) => {
  const { name } = request.params;
  if (!employees.includes(name)) {
    return response.status(404).json({ message: "Employee not found." });
  }

  const config = getCloudinaryConfig();
  if (!config) {
    return response.status(503).json({ message: "Cloudinary is not configured on the API server." });
  }

  const validationError = validateEmployeePhoto(request.body?.photo, request.user.id, config.cloudName);
  if (validationError) {
    return response.status(400).json({ message: validationError });
  }

  const profile = await EmployeeProfile.findOne({ owner: request.user._id, name })
    ?? new EmployeeProfile({ owner: request.user._id, name });
  profile.photo = request.body.photo;
  await profile.save();

  return response.json({ data: { name: profile.name, photo: profile.photo } });
});

export default router;
