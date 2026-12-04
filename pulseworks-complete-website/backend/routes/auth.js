import { Router } from "express";
import User from "../models/User.js";
import { hashPassword, verifyPassword } from "../security/passwords.js";
import {
  clearAuthCookie,
  resolveAuthUser,
  setUserAuthCookie,
} from "../security/tokens.js";

const router = Router();

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function validPassword(password) {
  return typeof password === "string" && password.length >= 8 && password.length <= 128;
}

router.post("/register", async (request, response) => {
  const { name, email, password } = request.body ?? {};
  if (
    typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80
    || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    || !validPassword(password)
  ) {
    return response.status(400).json({
      message: "Enter a name, valid email address, and password between 8 and 128 characters.",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    return response.status(409).json({ message: "An account with this email already exists." });
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: await hashPassword(password),
  });
  setUserAuthCookie(user, response);
  return response.status(201).json({ data: publicUser(user) });
});

router.post("/login", async (request, response) => {
  const { email, password } = request.body ?? {};
  if (typeof email !== "string" || !validPassword(password)) {
    return response.status(400).json({ message: "Enter a valid email address and password." });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return response.status(401).json({ message: "Email or password is incorrect." });
  }

  setUserAuthCookie(user, response);
  return response.json({ data: publicUser(user) });
});

router.get("/me", async (request, response) => {
  const user = await resolveAuthUser(request);
  return response.json({ data: user ? publicUser(user) : null });
});

router.post("/logout", async (request, response) => {
  clearAuthCookie(response);
  return response.json({ data: { signedOut: true } });
});

export default router;
