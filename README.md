# Zoomify

A real-time video conferencing platform built with the MERN stack and WebRTC, featuring interactive meetings, host controls, live captions, and tools that make collaboration more productive.

## Tech Stack

**Frontend:** React, Vite, Tailwind CSS, Framer Motion, Zustand, Socket.io Client

**Backend:** Node.js, Express.js, MongoDB, Mongoose, Socket.io, JWT, WebRTC

## Preview

![alt text](docs/image.png)
![alt text](docs/image-1.png)
![alt text](docs/image-2.png)
![alt text](docs/image-3.png)
![alt text](docs/image-4.png)
![alt text](docs/image-5.png)

## Key Features

- **Real-Time Meetings:** Peer-to-peer audio/video calls, screen sharing, live chat, reactions, and support for up to 10 participants.
- **Meeting Lobby:** Camera preview, microphone testing, and device selection before joining.
- **Host Controls:** Waiting rooms, participant management, meeting locks, mute controls, and live polls.
- **Live Captions:** Browser-based captions with downloadable transcripts.
- **Airtime Meter:** Tracks speaking time to encourage balanced participation.
- **Follow-up Tracker:** Collects action items from chat and captions into a meeting checklist.
- **Meeting Notes:** Generates structured notes containing decisions, poll results, and airtime summaries.
- **Scheduling:** Schedule meetings, manage upcoming sessions, and download calendar invitations.
- **Authentication:** JWT-based authentication, Google sign-in, password reset, and protected routes.
- **Personalization:** Profile management, theme preferences, and meeting settings.
- **Session Security:** Automatic inactivity logout and multi-device session management.

## Getting Started

**Requirements:** Node.js 20+ and MongoDB.

### 1. Clone the repository

```bash
git clone https://github.com/samoff04/Zoomify.git
cd Zoomify
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create a `server/.env` file:

Start the backend:

```bash
npm run dev
```

### 3. Configure the frontend

Open another terminal:

```bash
cd client
npm install
```

Create a `client/.env` file:

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed in the terminal, usually `http://localhost:5173`.

## Author

Samarth Varshney