# TaskPlanet Social - Mini Social Post Application

A full-stack social feed application inspired by the TaskPlanet Social page, built with React, Node.js, Express, and MongoDB.

## Project Structure

- `Frontend/` - React + Vite client styled with plain CSS
- `Backend/` - Express REST API + Mongoose models (2 collections: `users` and `posts`)

## Features

- Email and password signup/login with JWT authentication
- Create posts with text, image (file upload or URL), or both
- Public paginated feed with search and sorting (`All Post`, `Most Liked`, `Most Commented`, `Photos`, `My Posts`)
- Instant likes and comments storing usernames directly on post documents

## Local Setup

### Backend

```bash
cd Backend
npm install
cp .env.example .env
npm start
```

### Frontend

```bash
cd Frontend
npm install
cp .env.example .env
npm run dev
```

## Deployment

- **Database**: MongoDB Atlas (`users` and `posts` collections)
- **Backend (Render)**:
  - Root Directory: `Backend`
  - Build Command: `npm install`
  - Start Command: `npm start`
  - Environment Variables: `MONGO_URI`, `JWT_SECRET`, `NODE_ENV=production`, `CLIENT_URL`
- **Frontend (Vercel / Netlify)**:
  - Root Directory: `Frontend`
  - Build Command: `npm run build`
  - Output Directory: `dist`
  - Environment Variable: `VITE_API_URL` (e.g. `https://your-render-service.onrender.com/v1/api`)
