import Task from "../models/Task.js";
import Team from "../models/Team.js";
import createResourceRouter from "./resourceRouter.js";

async function validateTaskTeam(payload, request, existingTask) {
  const teamName = payload.team ?? existingTask?.team;
  if (typeof teamName !== "string" || !teamName.trim()) {
    return null;
  }

  if (payload.team !== undefined || !existingTask) {
    const teamExists = await Team.exists({ name: teamName.trim(), owner: request.user._id });
    if (!teamExists) {
      return { status: 400, message: "Select a team that exists." };
    }
  }

  return null;
}

export default createResourceRouter(Task, {
  resourceName: "Task",
  beforeSave: validateTaskTeam,
});
