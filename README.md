# Zoomify

A real-time video meeting app built with the MERN stack and WebRTC, featuring video calls, guest invite links, live chat, screen sharing, and auto-generated meeting notes.

## Tech Stack

**Frontend:** React, Vite, Tailwind CSS, Framer Motion, Zustand, Socket.io Client

**Backend:** Node.js, Express.js, MongoDB, Mongoose, Socket.io, JWT

## Overview

![alt text](docs/image.png)
![alt text](docs/image-1.png)
![alt text](docs/image-2.png)
![alt text](docs/image-3.png)
![alt text](docs/image-4.png)

## Features

- Peer-to-peer audio and video calls using WebRTC, with up to 10 participants per room.
- Create meetings and share an invite link. Join as a registered user or as a guest.
- Join still works when the camera or microphone is blocked or unavailable.
- Live chat with an unread badge, saved to the meeting record.
- Screen sharing.
- Meeting notes generated from the call: participants, duration, decisions, action items and reactions. These are rule-based, not an LLM.
- Animated emoji reactions.
- Focus Mode that dims everyone except the active speaker.
- Meetings end automatically when the room is empty. Meeting history and stats are shown on the dashboard.
- JWT authentication, protected routes and server-side room validation.
- Responsive interface with smooth animations.

## Getting Started

**Requirements:** Node.js 20+ and MongoDB.

Clone the repository:

```bash
git clone https://github.com/samoff04/Zoomify.git
cd Zoomify
```

### Backend

```bash
cd server
npm install
```

Create `server/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Start the server:

```bash
npm run dev
```

### Frontend

Open another terminal:

```bash
cd client
npm install
```

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

## Author

Samarth Varshney