# Zoomify

A real-time video meeting app built with the MERN stack and WebRTC. It covers the everyday meeting toolkit (lobby, host controls, polls, captions, scheduling) and adds three features aimed at making meetings fairer and more useful afterwards.

## Tech Stack

**Frontend:** React, Vite, Tailwind CSS, Framer Motion, Zustand, Socket.io Client

**Backend:** Node.js, Express.js, MongoDB, Mongoose, Socket.io, JWT

## Overview

![alt text](docs/image.png)
![alt text](docs/image-1.png)
![alt text](docs/image-2.png)
![alt text](docs/image-3.png)
![alt text](docs/image-4.png)
![alt text](docs/image-5.png)

## Features

**Meetings**
- Peer-to-peer audio and video calls with up to 10 participants per room.
- Pre-join lobby with camera preview, microphone level meter and device pickers.
- Invite links. Join as a registered user or as a guest.
- Schedule meetings for later, with an Upcoming list and an `.ics` calendar download.
- Camera, microphone and speaker switching during a call.
- Screen sharing, raise hand, animated reactions and live chat with an unread badge.
- Grid and speaker layouts, pin any participant, fullscreen and keyboard shortcuts (press `?` in a meeting).
- Join still works when the camera or microphone is blocked or unavailable.

**Host controls**
- Waiting room with admit and decline, lock meeting, mute all, ask a participant to mute, remove a participant, end for everyone.
- Host-run polls with live results.

**What makes it different**
- **Airtime meter:** shows how much each person has spoken and nudges when one voice dominates, so quieter people get a say. Totals are saved with the meeting.
- **Follow-ups tracker:** action items found in chat and captions, plus ones you add by hand, are saved per meeting and collected on your dashboard as a checklist.
- **Captions to notes:** live captions (Chrome and Edge) feed a downloadable transcript and the generated meeting notes, which also include decisions, poll results and airtime. Notes are rule-based, not produced by a language model.

**Account**
- Profile photo upload with zoom and reposition, name, headline and bio.
- Preferences: join muted, join with camera off, captions on by default.
- Light, dark or system theme.
- Change password and delete account.
- JWT authentication and protected routes.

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