# Grand Warden

## Project Overview

`Grand Warden` is a full-stack monitoring and communication platform for hostel management. It consists of:

- `client/` — a React + Vite frontend for students and wardens
- `server/` — an Express + MongoDB backend with JWT auth and Socket.IO real-time updates

The project supports:

- student and warden authentication
- gatepass requests and approvals
- broadcast notifications
- real-time student location tracking
- SOS alert generation and resolution
- system settings management

---

## Repository Structure

- `package.json` — root scripts for starting frontend and backend together
- `client/` — React application powered by Vite
- `server/` — Express API server with database models and Socket.IO support

---

## Prerequisites

- Node.js 18+ / npm 10+
- MongoDB instance (local or Atlas)

---

## Root Setup

From the repository root:

```bash
cd d:\Web-Dev\Grand_warden
npm install
```

Then install client and server dependencies separately:

```bash
cd client && npm install
cd ..\server && npm install
```

---

## Running the App

### Development Mode

At root, run:

```bash
npm run dev
```

This executes:

- `npm run server` — starts `server` with `nodemon` on port `5000`
- `npm run client` — starts Vite frontend after the server is ready

### Production / Full Build Mode

Build the frontend and run the server:

```bash
npm run start:full
```

This command clears `client/dist`, builds the React app, and starts the Express server.

---

## Environment Variables

The backend reads environment variables from `server/.env`.

Example:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/grand_warden
JWT_SECRET=your_super_secret_key_123
```

Important values:

- `PORT` — port for Express/Socket.IO server
- `MONGODB_URI` — MongoDB connection string
- `JWT_SECRET` — secret used for signing and verifying JWT tokens

---

## Client Details (`client/`)

### Stack

- React 19
- Vite
- React Router DOM
- Axios
- Socket.IO Client
- Leaflet + React Leaflet for maps
- ESLint for linting

### Scripts

From `client/`:

```bash
npm run dev
npm run build
npm run preview
npm run lint
```

### Key Features

- Login and registration flows
- Student dashboard and warden dashboard pages
- Gatepass request creation and status tracking
- Broadcast alert center and alert history
- Real-time location updates using Socket.IO
- Map-based student location display using Leaflet
- Profile viewing and update flows

### Frontend Build

The production build output is written to `client/dist`, which the server serves as static files.

---

## Server Details (`server/`)

### Stack

- Express 5
- MongoDB with Mongoose
- JWT authentication
- BCrypt for password hashing
- Socket.IO for real-time events
- CORS support
- Nodemon for development

### Scripts

From `server/`:

```bash
npm run dev
npm start
```

### Core Behavior

- Serves API routes under `/api/*`
- Serves built React app from `../client/dist`
- Uses `express.json()` and `cors()` middleware
- Connects to MongoDB with `mongoose.connect(...)`
- Initializes default system settings when none exist
- Protects routes with JWT middleware
- Emits real-time events to connected clients via Socket.IO

### Authentication

Routes:

- `POST /api/auth/register` — user registration
- `POST /api/auth/login` — user login

Authenticated routes require `Authorization: Bearer <token>` header.

### API Endpoints

Notifications:

- `GET /api/notifications`
- `POST /api/notifications`
- `DELETE /api/notifications/:id`

Gatepasses:

- `GET /api/gatepasses`
- `POST /api/gatepasses`
- `PATCH /api/gatepasses/:id`

Users:

- `GET /api/users`
- `PATCH /api/users/:id`
- `DELETE /api/users/:id`

Settings:

- `GET /api/settings`
- `PATCH /api/settings`

Alerts:

- `GET /api/alerts`

### Socket.IO Events

The server listens for and emits:

- `register` — associate a socket with a student
- `location-update` — receive student location webhooks and broadcast `student-position-sync`
- `sos-triggered` — log SOS alerts and broadcast `new-sos`
- `sos-terminated` — mark emergency as resolved and broadcast `new-sos`
- `disconnect` — log disconnect alerts and broadcast `new-sos`

### Real-time Tracking

When a student sends `location-update`, the server:

- broadcasts live location to wardens
- updates the student record with `lastLat`, `lastLng`, `lastBattery`, and `lastSeen`
- saves periodic location history documents every 10 minutes

---

## Notes

- The backend serves the frontend bundle in production, so the server can be deployed on a single host.
- If port `5000` is already in use, the server prints an error and exits.
- The `JWT_SECRET` must be set before starting the server in production.

---

## Recommended Workflow

1. Configure `server/.env`
2. Install dependencies in root, client, and server
3. Run `npm run dev` from the root
4. Open `http://localhost:5173` for the client app

---

## Useful Commands Summary

- `npm install` — install root dependencies
- `cd client && npm install` — install frontend dependencies
- `cd server && npm install` — install backend dependencies
- `npm run dev` — start both client and server in development
- `npm run start:full` — build frontend and start backend server
- `cd client && npm run build` — build frontend bundle
- `cd server && npm run dev` — start backend with hot reload
