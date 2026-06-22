# Zoomify

Zoomify is a full-stack real-time video conferencing application built with the MERN stack and WebRTC. It features secure JWT authentication, peer-to-peer video calling, live chat, AI meeting notes, emoji reactions, and focus mode with a modern glassmorphism UI.

## Features

* WebRTC-based peer-to-peer video and audio
* Socket.io signaling server
* Create and join meetings with unique room IDs
* Real-time chat and media status synchronization
* Screen sharing support
* AI Meeting Notes
* Physics-based emoji reactions
* Cinematic Focus Mode
* Meeting history and statistics dashboard
* Responsive UI with animations

## Tech Stack

### Frontend

React • Vite • Tailwind CSS • Framer Motion • Zustand • Socket.io Client • Axios

### Backend

Node.js • Express.js • MongoDB • Mongoose • Socket.io • JWT • bcryptjs • Helmet • express-rate-limit • express-validator

## Overview

![alt text](images/image.png)
![alt text](images/image-1.png)
![alt text](images/image-2.png)
![alt text](images/image-3.png)
![alt text](images/image-4.png)

## Project Structure

```text
zoomify/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   │   ├── dashboard/
│   │   │   ├── meeting/
│   │   │   ├── layout/
│   │   │   └── ui/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── store/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── socket/
│   │   └── index.js
│   ├── .env.example
│   └── package.json
│
├── images/
│
├── .gitignore
└── README.md
```

## Getting Started

### Clone Repository

```bash
git clone https://github.com/samoff04/Zoomify.git
cd Zoomify
```

### Backend Setup

```bash
cd server
npm install
npm run dev
```

### Frontend Setup

```bash
cd client
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and backend on `http://localhost:5000`.

### Environment Variables

Create a `.env` file inside `server/` using `.env.example` as a reference.

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Create a `.env` file inside `client/` using `.env.example` as a reference.

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

## Key Features

### AI Meeting Notes

Generate structured meeting summaries with key points and action items synchronized across participants.

### Reaction Burst

Real-time animated emoji reactions visible to all users.

### Focus Mode

Highlights the active speaker while dimming other participants.

## API Endpoints

### Authentication

* POST `/api/auth/register`
* POST `/api/auth/login`
* POST `/api/auth/logout`
* GET `/api/auth/me`

### Meetings

* POST `/api/meetings`
* GET `/api/meetings`
* GET `/api/meetings/:roomId`
* PUT `/api/meetings/:roomId/end`

## Security

* JWT authentication
* Password hashing with bcrypt
* Protected routes
* Helmet security headers
* Global and auth-specific rate limiting
* Environment variable based configuration
* Restricted CORS policy

## Future Enhancements

* TURN server support
* Meeting recording
* Waiting rooms and host controls
* Whiteboard collaboration
* React Native mobile app

## Author

Samarth Varshney