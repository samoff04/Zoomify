# Zoomify

A real-time video conferencing application built with the MERN stack and WebRTC, featuring video calls, live chat, AI meeting notes, and interactive meeting controls.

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

- Real-time audio and video calls using WebRTC.
- Meeting creation and joining through unique room IDs.
- Socket.io-based signaling and real-time communication.
- Live chat and screen sharing.
- AI-generated meeting summaries and action items.
- Interactive emoji reactions with physics-based animations.
- Focus Mode with active speaker highlighting.
- Meeting history and activity dashboard.
- JWT authentication and protected routes.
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