# ✦ Fundoo Notes — Frontend Application

> A modern, responsive, and full-featured note-taking Single Page Application (SPA) inspired by Google Keep, built using **React 18**, **Vite**, **React Router v6**, and modern CSS. Seamlessly integrated with the Spring Boot backend REST APIs, MySQL, Redis, ActiveMQ, and Gmail SMTP services.

---

## 📖 Table of Contents
- [Overview](#-overview)
- [Key Features](#-key-features)
- [Architecture & Tech Stack](#-architecture--tech-stack)
- [Project Directory Structure](#-project-directory-structure)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Configuration](#environment-configuration)
  - [Running Locally](#running-locally)
- [Application Flow & Features Breakdown](#-application-flow--features-breakdown)
  - [Authentication & Account Verification](#1-authentication--account-verification)
  - [Notes Management & Customization](#2-notes-management--customization)
  - [Smart Labels](#3-smart-labels)
  - [Real-Time Reminders & Audio/Voice Alarm](#4-real-time-reminders--audiovoice-alarm)
  - [Archive & Permanent Trash Deletion](#5-archive--permanent-trash-deletion)
- [API Integration Specification](#-api-integration-specification)
- [Testing & Quality Assurance](#-testing--quality-assurance)
- [Production Build & Vercel Deployment](#-production-build--vercel-deployment)
- [Author & Credits](#-author--credits)

---

## 🌟 Overview
**Fundoo Notes** provides a clean, intuitive, and high-performance user experience to capture ideas, organize daily tasks with smart labels, manage colored sticky notes, and receive real-time audible reminder alerts directly through PC speakers and desktop popups. 

Zero mock data is used — every transaction and state change communicates in real-time with the Spring Boot backend (`http://localhost:8080`).

---

## 🚀 Key Features

| Category | Feature Description |
|---|---|
| 🔐 **Authentication** | Secure JWT authentication with token persistence, profile fetching, token blacklisting logout, and protected route wrappers. |
| 📧 **Email Verification** | 2-step registration verification via clickable link dispatched to user's real email using Gmail SMTP and ActiveMQ JMS listener. |
| 🔑 **Password Recovery** | Forgot password flow with real 6-digit numeric OTP sent to the user's Gmail inbox with countdown expiration. |
| 📝 **Notes Engine** | In-place rich note creation, real-time title & description editing, pin/unpin toggles, and live search filtering. |
| 🎨 **Color Customization** | Material-inspired 6-color palette (White, Peach, Yellow, Mint Green, Ice Blue, Lilac) with dynamic CSS theme switching. |
| 🏷️ **Smart Labels** | Full CRUD for labels (Create, Edit name in-place, Delete) with interactive sidebar navigation and multi-label tagging on notes. |
| ⏰ **Real-Time Reminders** | Set, update, and remove date/time reminders for notes. |
| 🔊 **Audible Alarm & PC Voice** | In-browser Web Audio API chime beeps + Native PC Speech Synthesis (`"Reminder alert for: [Note Title]"`) and pulsing popup modal on reminder trigger. |
| 🗄️ **Archive & Trash** | Instant note archiving, soft delete to Trash, restore notes, and permanent database purge ("Delete forever"). |

---

## 🛠️ Architecture & Tech Stack

- **Framework:** [React 18](https://react.dev/)
- **Build Tool & Dev Server:** [Vite](https://vitejs.dev/)
- **Routing:** [React Router v6](https://reactrouter.com/) (Browser Router, Nested Layouts, Protected Routes)
- **HTTP Client:** [Axios](https://axios-http.com/) (Centralized API client with JWT `Bearer` token request interceptor)
- **Testing:** [Vitest](https://vitest.dev/) & [React Testing Library](https://testing-library.com/) with JSDOM
- **Audio & Speech Engine:** Native Web Audio API (`AudioContext`, `OscillatorNode`) + `window.speechSynthesis`
- **Styling:** Modern CSS with custom properties (CSS variables), Flexbox, CSS Grid, and responsive viewports
- **Deployment Host:** [Vercel](https://vercel.com/) with SPA rewrite configuration

---

## 📁 Project Directory Structure

```text
fundoo-frontend/
├── public/                     # Static assets & favicon
├── src/
│   ├── assets/                 # SVGs and images
│   ├── components/             # Reusable UI components
│   │   ├── layout/
│   │   │   └── AppLayout.jsx   # Topbar, responsive sidebar, user avatar menu, alarm listener
│   │   ├── AlarmModal.jsx      # Animated pulsing reminder modal popup
│   │   ├── ColorPicker.jsx     # Material-inspired color swatch selector
│   │   ├── Navbar.jsx          # Collapsible sidebar with navigation links & labels CRUD
│   │   ├── NoteCard.jsx        # Note presentation, in-place edit, color changer, actions
│   │   ├── ProtectedRoute.jsx  # Route guard checking JWT token authentication
│   │   └── SearchBar.jsx       # Real-time search query input
│   ├── hooks/
│   │   └── useReminderAlarm.js # Background polling hook checking scheduled reminders & triggering alarms
│   ├── pages/                  # Top-level view routes
│   │   ├── ArchivePage.jsx     # Archived notes list & unarchive actions
│   │   ├── DashboardPage.jsx   # Main view (Pinned & Other notes, inline note creation)
│   │   ├── ForgotPasswordPage.jsx # 2-step OTP verification and password reset
│   │   ├── LoginPage.jsx       # Sign in page
│   │   ├── RegisterPage.jsx    # User registration with email verification notice
│   │   ├── ReminderPage.jsx    # Reminders management & time scheduler
│   │   ├── TrashPage.jsx       # Trashed notes, restore, and permanent deletion
│   │   └── VerifyEmailPage.jsx # Handles verification token link clicks from email
│   ├── router/
│   │   └── AppRoutes.jsx       # Route declarations and nested router tree
│   ├── services/               # Axios API abstraction services
│   │   ├── authService.js      # Auth, logout, forgot-password, verify-email
│   │   ├── labelService.js     # Labels CRUD and note label associations
│   │   ├── noteService.js      # Notes CRUD, pin, archive, trash, color
│   │   └── reminderService.js  # Reminders CRUD
│   ├── utils/
│   │   ├── alarmSound.js       # Web Audio API chime synthesizer & speech synthesis
│   │   ├── apiClient.js        # Axios instance with interceptors and base URL
│   │   ├── noteColors.js       # Color palette hex map and label definitions
│   │   └── token.js            # LocalStorage JWT token management
│   ├── App.jsx                 # Root component
│   ├── index.css               # Global design tokens, layout styling, animations
│   └── main.jsx                # Vite React root mounting
├── .env                        # Local environment variables
├── vercel.json                 # Vercel deployment SPA rewrite rules
├── package.json                # Project dependencies and test/build scripts
└── vite.config.js              # Vite configuration
```

---

## ⚡ Getting Started

### Prerequisites
- **Node.js:** v18.x or v20.x+
- **npm:** v9.x+ (or `pnpm` / `yarn`)
- **Backend Server:** Running on `http://localhost:8080` (or your deployed Railway/Render URL)

### Installation
Clone the repository and install dependencies:
```bash
git clone https://github.com/ashishsrivastava1712/fundoo-frontend.git
cd fundoo-frontend
git checkout develop
npm install
```

### Environment Configuration
Create a `.env` file in the root directory:
```env
# URL pointing to the Spring Boot REST Backend
VITE_API_BASE_URL=http://localhost:8080
```
> For production deployment (e.g. Vercel), set `VITE_API_BASE_URL` to your live backend domain (e.g. `https://fundoo-backend-production-xxxx.up.railway.app`).

### Running Locally
Start the Vite development server:
```bash
npm run dev
```
Open your browser and navigate to: **`http://localhost:5173`**

---

## 🔍 Application Flow & Features Breakdown

### 1. Authentication & Account Verification
- **Registration (`/register`):** User submits name, email, and password. The backend stores the account with `verified = false` and emits an ActiveMQ registration event.
- **Email Verification Link (`/verify-email?token=...`):** A real transactional HTML email is delivered to the user's Gmail inbox. Clicking **"Verify My Account"** calls `GET /api/users/verify-email?token=...`, activates the account in MySQL, and directs the user to login.
- **Login (`/login`):** Validates credentials and verifies that the account has been confirmed. Stores the JWT token in `localStorage`.
- **User Profile & Logout:** The top bar displays dynamic user initials (e.g., "A"). Clicking reveals a dropdown with user details and a **Logout** button that blacklists the token on the server.

### 2. Notes Management & Customization
- **Inline Creation:** Simple click-to-expand note form on the dashboard.
- **In-place Editing:** Double-click or click edit on any `NoteCard` to edit title and content inline without modal context switching.
- **Palette Switcher:** Pick from 6 soothing card colors with instant database update via `PUT /api/notes/{id}`.
- **Pinning:** Pinned notes stay highlighted in a dedicated top grid section.

### 3. Smart Labels
- Create new labels directly from the left sidebar.
- In-place renaming and deletion of labels.
- Associate notes to labels; label chips render dynamically on the cards.

### 4. Real-Time Reminders & Audio/Voice Alarm
- Schedule reminders with datetime inputs.
- **Background Monitor (`useReminderAlarm` hook):** Checks active reminders every 10 seconds.
- **Alarm Trigger:**
  - Melodic 4-tone chime synthesizer through Web Audio API (`D5` -> `F#5` -> `A5` -> `D6`).
  - Text-to-Speech audio alert reading: *"Reminder alert for: [Note Title]"*.
  - Native browser desktop notification.
  - Pulsing modal with a **"Dismiss Alarm"** button.

### 5. Archive & Permanent Trash Deletion
- **Archive (`/archive`):** Safely stash notes out of the main view with one-click restore.
- **Trash (`/trash`):** Soft deleted notes can be restored back to the board or deleted permanently ("Delete forever") via `DELETE /api/notes/{id}`.

---

## 📡 API Integration Specification

The frontend connects to the following Spring Boot REST endpoints:

| Endpoint | Method | Description |
|---|---|---|
| `/api/users/register` | `POST` | Register a new user |
| `/api/users/login` | `POST` | Authenticate and obtain JWT token |
| `/api/users/verify-email` | `GET` | Verify email address via token |
| `/api/users/me` | `GET` | Get authenticated user profile |
| `/api/users/logout` | `POST` | Blacklist token in Redis and log out |
| `/api/users/forgot-password` | `POST` | Request password reset OTP |
| `/api/users/reset-password` | `POST` | Reset password using OTP |
| `/api/notes` | `GET`, `POST` | Fetch all user notes / Create a note |
| `/api/notes/{id}` | `PUT`, `DELETE` | Update note / Delete note permanently |
| `/api/notes/{id}/pin` | `PATCH` | Toggle note pin state |
| `/api/notes/{id}/archive` | `PATCH` | Toggle note archive state |
| `/api/notes/{id}/trash` | `PATCH` | Toggle note trash state |
| `/api/labels` | `GET`, `POST` | Fetch labels / Create label |
| `/api/labels/{id}` | `PUT`, `DELETE` | Update label / Delete label |
| `/api/reminders` | `GET`, `POST`, `PUT`, `DELETE` | Manage reminder schedules |

---

## 🧪 Testing & Quality Assurance

Comprehensive unit and integration test suites written in Vitest and React Testing Library:
```bash
# Run Vitest test suite once
npm test -- --run

# Run Vitest in watch mode
npm test

# Run production build validation
npm run build
```
- **Test Status:** 9/9 passing tests (Reminder Flow & Label Edit Flow).
- **Build Status:** Vite production build succeeds with clean tree shaking and asset minification.

---

## 🚀 Production Build & Vercel Deployment

### Build Command:
```bash
npm run build
```
Generates production-ready static assets in the `/dist` directory.

### Deploying to Vercel:
1. Push your code to GitHub (`develop` or `main` branch).
2. Go to [Vercel Dashboard](https://vercel.com) and click **"Add New Project"**.
3. Import the `fundoo-frontend` repository.
4. Set the Environment Variable:
   - `VITE_API_BASE_URL` = `https://<your-deployed-backend-url>`
5. Click **Deploy**. Vercel will automatically read `vercel.json` for routing rewrites and serve the application globally with SSL enabled.

---

## 👤 Author & Credits

- **Author:** Ashish Srivastava  
- **Email:** [isroasaws@gmail.com](mailto:isroasaws@gmail.com)  
- **GitHub:** [@ashishsrivastava1712](https://github.com/ashishsrivastava1712)  
- **Repository:** [fundoo-frontend](https://github.com/ashishsrivastava1712/fundoo-frontend)
