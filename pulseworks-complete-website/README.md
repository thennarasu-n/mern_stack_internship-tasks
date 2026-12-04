# Fastline Race Management

Fastline is a React/JavaScript race-management workspace backed by an Express API and MongoDB/Mongoose. It includes account login, simulated car telemetry, and a Gemini-powered conversational assistant.

## Requirements

- Node.js 18 or newer
- MongoDB Community Server running locally, or a MongoDB Atlas connection string

MongoDB Compass is a desktop client for viewing the database; it does not run the MongoDB server.

## Start the services (Windows PowerShell)

Start MongoDB Server first. For a local installation, check that port 27017 is accepting connections:

```powershell
Test-NetConnection 127.0.0.1 -Port 27017
```

In terminal 1, start the API:

```powershell
cd backend
Copy-Item .env.example .env
npm install
```

Before starting the API, configure `MONGODB_URI` in `backend/.env` for your local MongoDB or Atlas database, set `JWT_SECRET` to a unique random value of at least 32 bytes, and set `GEMINI_API_KEY` to your Gemini API key. Generate a JWT secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and keep both secrets private. Never put the Gemini key in frontend variables or commit it. The default model is `gemini-flash-lite-latest`; change `GEMINI_MODEL` only if your project has access to a different model. Then run `npm start` in the backend terminal. The API listens at `http://localhost:5000`.

In terminal 2, start the frontend:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open the Vite URL printed in the terminal (usually `http://localhost:5173`). Register an account; passwords are salted and hashed with scrypt, and the API uses signed JWTs in HttpOnly cookies for authentication.

Under **Race control**, PulseAI can chat about general topics, cars, and Fastline. If a simulated car is selected, its latest simulated telemetry is sent as optional context. Chat history stays in the browser; messages are sent to Gemini to generate replies. Google's API data policies apply.

## Cloudinary photos

1. Create a Cloudinary account and open the dashboard.
2. Copy the **Cloud name**, **API Key**, and **API Secret** into `backend/.env` as `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. Keep the API Secret on the backend; do not add it to frontend environment variables or commit it.
3. Restart the backend so it loads the new environment values.
4. Sign in to Fastline. Under **Team**, add JPEG, PNG, or WebP employee profile photos up to 5 MB. Under **Projects**, choose a car photo in the same formats and size limit.

The browser uploads directly to Cloudinary using signed requests from the authenticated backend. The API secret is never sent to the browser. Projects and tasks can still be created without uploads; requesting an upload signature returns a clear configuration error if Cloudinary is not configured.

## MongoDB Compass

Connect Compass using the same MongoDB connection URI as `MONGODB_URI` in `backend/.env`. Once you register and create race data, view the `fastline` database and its `users`, `teams`, `tasks`, and `raceprojects` collections. Atlas users must allow their current IP in Atlas Network Access.

## API and Postman

Import `backend/postman/Fastline API.postman_collection.json` into Postman. Register or sign in first; Postman keeps the JWT cookie for subsequent requests.

- `POST` `/api/auth/register`, `POST` `/api/auth/login`, `GET` `/api/auth/me`, `POST` `/api/auth/logout`
- `GET` `/api/health`
- `GET` / `POST` `/api/tasks`, `/api/teams`, `/api/projects`
- `GET` / `PUT` / `PATCH` / `DELETE` `/api/tasks/:id`, `/api/teams/:id`, `/api/projects/:id`
- `GET` `/api/employees`; `PUT` `/api/employees/:name/profile-photo`
- `POST` `/api/cloudinary/project-image-signature`, `/api/cloudinary/employee-photo-signature`
- `GET` `/api/telemetry` returns clearly labelled simulated car details
- `POST` `/api/pulseai/chat` sends recent conversation messages and optional simulated car context to Gemini

Create a team before creating a task. Workspace records are scoped to the signed-in account.

## Tests

```powershell
cd backend
npm test
```
