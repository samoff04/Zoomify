# Zoomify

A real-time video meeting app built with the MERN stack and WebRTC. It covers the everyday meeting toolkit and adds features that make meetings fairer and more useful afterwards.

## Tech Stack

**Frontend:** React, Vite, Tailwind CSS, Framer Motion, Zustand, Socket.io Client

**Backend:** Node.js, Express.js, MongoDB, Mongoose, Socket.io, JWT

## Overview

![alt text](docs/image.png)
---
![alt text](docs/image-1.png)
---
![alt text](docs/image-2.png)
---
![alt text](docs/image-3.png)
---
![alt text](docs/image-4.png)
---
![alt text](docs/image-5.png)
---
![alt text](docs/image-6.png)
---
![alt text](docs/image-7.png)
---

## Features

- **Meetings:** peer-to-peer video for up to 10 people, pre-join lobby with device preview, guest join via invite link, scheduling with `.ics` export, screen sharing, chat, reactions, raise hand, grid and speaker layouts.
- **Video:** background blur and image backgrounds that run in the browser, selectable video quality (Auto, 360p, 720p, 1080p), automatic bitrate adaptation and a live connection indicator.
- **Host controls:** waiting room, lock meeting, mute all, remove participant, end for everyone, live polls.
- **Airtime meter:** shows how much each person has spoken and nudges when one voice dominates.
- **Follow-ups tracker:** action items from chat and captions are saved per meeting and collected on the dashboard.
- **Captions to notes:** live captions feed a downloadable transcript and rule-based meeting notes.
- **Account:** email or Google sign-in, forgot password, profile photo editor, light and dark theme, preferences.
- **Security:** session-only sign-in by default, 30-minute idle logout, sign out other devices, hashed single-use reset tokens, rate limiting.

## Getting Started

**Requirements:** Node.js 20+ and MongoDB.

```bash
git clone https://github.com/samoff04/Zoomify.git
cd Zoomify
```

**Backend**

```bash
cd server
npm install
```

Create `server/.env`:

```bash
npm run dev
```

**Frontend**

```bash
cd client
npm install
```

Create `client/.env`:

```bash
npm run dev
```

## Author

Samarth Varshney