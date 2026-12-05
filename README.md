# Fundoo Notes — Frontend

A modern, responsive **React 19 + Vite 8** single-page application (SPA) for **Fundoo Notes**, enabling users to register, verify email, capture, colour-code, label, search, archive, trash, and schedule real-time browser alarms for their notes.

> **Branching Convention:** This repository follows GitFlow. The `main` branch holds the project documentation (`README.md`). The complete React source code and Vitest + React Testing Library test suite reside on the `develop` branch.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Features](#2-features)
3. [Tech Stack](#3-tech-stack)
4. [System Architecture (Detailed)](#4-system-architecture-detailed)
5. [How to Connect Frontend to Backend](#5-how-to-connect-frontend-to-backend)
6. [Complete Project Structure](#6-complete-project-structure)
7. [Test Folders & Complete Test Suite Inventory](#7-test-folders--complete-test-suite-inventory)
8. [Application Routing](#8-application-routing)
9. [API Integration Reference](#9-api-integration-reference)
10. [Prerequisites & Setup Instructions](#10-prerequisites--setup-instructions)
11. [Execution Steps](#11-execution-steps)
11b. [How to Clone, Set Up & Run (For Other Users)](#how-to-clone-set-up--run-for-other-users)
11a. [How to Start the Application](#how-to-start-the-application)
12. [Testing Instructions](#12-testing-instructions)
13. [Author](#13-author)

---

## 1. Project Overview

**Fundoo Notes Frontend** is the client-side web application for the Fundoo Notes platform. Built with **React 19**, **React Router 7**, **Axios**, and **Vite 8**, it communicates with the **Fundoo Notes Spring Boot Backend** (`fundoo-backend`) over JWT-authenticated REST APIs and provides a persistent workspace shell with live search, label filtering, note lifecycle controls, and real-time browser reminder alarms (audio chime, spoken voice alert, modal dialog, and desktop notification).

---

## 2. Features

- **User Authentication & Session Security**
  - User registration with first name, email, and password (`/register`).
  - Email/password login returning a JWT stored in `localStorage` (`/login`).
  - Automatic `Authorization: Bearer <token>` injection on outgoing API requests via Axios interceptors (`src/utils/apiClient.js`).
  - Automatic token cleanup and redirect to `/login` on `401 Unauthorized` responses from protected endpoints.
  - Route guarding via `ProtectedRoute` and server-backed logout (`POST /api/users/logout`).
- **Email Verification**
  - Verifies newly registered accounts via SMTP verification links at `/verify-email?token=<token>` with verifying, success, and error states.
- **Two-Step Password Recovery (Forgot Password)**
  - Integrated two-step recovery flow at `/forgot-password`: request a 6-digit OTP to a registered email, then submit the OTP and a new password to reset credentials.
- **Notes Management (CRUD & Lifecycle)**
  - Create notes with title, description, and background colour directly from the dashboard composer.
  - Inline editing of note title, description, and colour on `NoteCard`.
  - **Pin / Unpin** notes (pinned notes always sort first) with `All`, `Pinned`, and `Others` filter tabs.
  - **Archive / Unarchive** notes with a dedicated Archive view (`/archive`).
  - **Trash / Restore / Delete Forever** workflow with confirmation prompt on permanent deletion (`/trash`).
- **Colour Palette (`ColorPicker`)**
  - Seven accessible colour swatches (`Default`, `Yellow`, `Red`, `Orange`, `Green`, `Blue`, `Purple`) available when composing or editing notes.
- **Label Organisation**
  - Create, rename, and delete custom labels in the persistent sidebar with client-side duplicate and length validation.
  - Filter active dashboard notes by clicking any label in the sidebar.
  - Assign and remove labels on individual notes via the inline label picker or label chips.
- **Reminders & Real-Time Browser Alarms**
  - Schedule reminders directly on any `NoteCard` or from the dedicated Reminders page (`/reminders`).
  - View, edit, and delete scheduled reminders with future date/time validation.
  - Background polling hook (`useReminderAlarm`, every 10 seconds) that detects due reminders and triggers:
    - Real-time `AlarmModal` popup showing note title, description, and scheduled time.
    - Melodic Web Audio API chime (`playAlarmSound`).
    - Spoken voice alert via browser Speech Synthesis (`speakAlert`).
    - Native browser desktop notification via the Web `Notification` API (when permitted).
- **Live Search & Responsive Workspace**
  - Global top-bar `SearchBar` filtering notes across Dashboard, Archive, Trash, and unscheduled notes on Reminders.
  - Account avatar dropdown in the top bar displaying the signed-in user's name and email, mobile navigation drawer with backdrop scrim, and auto-dismissing status toasts.

---

## 3. Tech Stack

| Category | Technology |
| :--- | :--- |
| **UI Framework** | React `19.3.x`, React DOM `19.3.x` |
| **Routing** | React Router DOM `7.18.x` |
| **HTTP Client** | Axios `1.21.x` |
| **Build Tool & Dev Server** | Vite `8.3.x`, `@vitejs/plugin-react` `6.1.x` |
| **Testing** | Vitest `4.1.x`, React Testing Library `16.3.x`, `@testing-library/user-event`, `@testing-library/jest-dom`, JSDOM `25.0.x` |
| **Linting** | ESLint `10.14.x`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` |
| **Browser APIs** | `localStorage`, Web Audio API, Web Speech Synthesis API, Web Notifications API |

---

## 4. System Architecture (Detailed)

### 4.1 Frontend Layered Architecture & Backend Integration

```mermaid
flowchart TB
    subgraph Entry["Entry & Routing Layer"]
        Main["main.jsx → App.jsx"]
        Router["AppRoutes.jsx (React Router 7)"]
        Guard["ProtectedRoute.jsx<br/>Checks JWT in localStorage"]
        Main --> Router
        Router --> PublicPages["Public Pages<br/>Login | Register | ForgotPassword | VerifyEmail"]
        Router --> Guard
    end

    subgraph Shell["Workspace Shell & State Layer"]
        Layout["AppLayout.jsx<br/>Sidebar Labels | Global Search | Outlet Context | Toasts"]
        Navbar["Navbar.jsx + SearchBar.jsx"]
        AlarmHook["useReminderAlarm.js<br/>Polls every 10s for due reminders"]
        AlarmUI["AlarmModal.jsx + alarmSound.js<br/>Web Audio Chime + Speech + Desktop Notification"]
        Guard --> Layout
        Layout --> Navbar
        Layout --> AlarmHook
        AlarmHook --> AlarmUI
    end

    subgraph Views["Protected Pages & UI Components"]
        Pages["Pages<br/>DashboardPage | ReminderPage | ArchivePage | TrashPage"]
        Components["Reusable Components<br/>NoteCard | ColorPicker"]
        Layout --> Pages
        Pages --> Components
    end

    subgraph Services["Service & HTTP Layer"]
        SvcModules["Services<br/>authService | noteService | labelService | reminderService"]
        ApiClient["apiClient.js (Axios)<br/>Base URL: VITE_API_BASE_URL<br/>Req Interceptor: Bearer JWT<br/>Res Interceptor: 401 → /login"]
        TokenUtil["token.js (localStorage)"]
        Pages --> SvcModules
        Layout --> SvcModules
        PublicPages --> SvcModules
        AlarmHook --> SvcModules
        SvcModules --> ApiClient
        ApiClient --> TokenUtil
    end

    subgraph Backend["Fundoo Notes Backend (Spring Boot :8080)"]
        CORS["CorsConfig<br/>Allowed Origin: http://localhost:5173"]
        RestAPI["REST Controllers<br/>/api/users | /api/notes | /api/labels | /api/reminders"]
        Stores[("MySQL + Redis + ActiveMQ + RabbitMQ")]
        CORS --> RestAPI --> Stores
    end

    ApiClient -->|HTTP JSON + Authorization: Bearer JWT| CORS
```

### 4.2 Authentication, Protected Request & Alarm Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Login as LoginPage
    participant AuthSvc as authService.js
    participant Axios as apiClient.js
    participant Token as token.js (localStorage)
    participant API as Spring Boot Backend (:8080)
    participant Dash as DashboardPage & AppLayout

    User->>Login: Enter email & password
    Login->>AuthSvc: loginUser(credentials)
    AuthSvc->>Axios: POST /api/users/login
    Axios->>API: POST http://localhost:8080/api/users/login
    API-->>Axios: 200 OK { token: "<JWT>" }
    Login->>Token: setToken("<JWT>")
    Login->>Dash: navigate("/dashboard")

    Dash->>Axios: GET /api/notes, GET /api/labels, GET /api/reminders
    Axios->>Token: getToken()
    Token-->>Axios: "<JWT>"
    Axios->>API: Request with Authorization: Bearer <JWT>
    API-->>Axios: 200 OK JSON data
    Axios-->>Dash: Hydrate notes, sidebar labels & reminder polling

    Note over Axios,API: If token expires or is blacklisted (401 on protected URL):
    API-->>Axios: 401 Unauthorized
    Axios->>Token: removeToken()
    Axios->>Login: window.location.assign("/login")
```

### 4.3 Layer-by-Layer Responsibilities

| Layer | Folder | Responsibility |
| :--- | :--- | :--- |
| **Routing & Guards** | `src/router/`, `src/components/ProtectedRoute.jsx` | Maps public and protected routes; redirects unauthenticated visitors to `/login`. |
| **Workspace Shell** | `src/layouts/AppLayout.jsx` | Owns shared layout chrome (`Navbar`, sidebar labels CRUD, mobile drawer, global search query passed via React Router `Outlet` context, and active alarm monitoring). |
| **Pages** | `src/pages/` | Page-level containers coordinating data fetching, mutations, filtering, and user feedback for Auth, Dashboard, Reminders, Archive, and Trash. |
| **UI Components** | `src/components/` | Focused presentational & interactive widgets (`NoteCard`, `ColorPicker`, `Navbar`, `SearchBar`, `AlarmModal`, `ProtectedRoute`). |
| **Custom Hooks** | `src/hooks/useReminderAlarm.js` | Encapsulates 10-second reminder polling, due-time detection, deduplication of fired alarms, and multi-channel alert triggering. |
| **API Services** | `src/services/` | Thin, cohesive HTTP wrappers over `apiClient` grouped by domain (`authService`, `noteService`, `labelService`, `reminderService`). |
| **Utilities** | `src/utils/` | Axios client + JWT interceptors (`apiClient.js`), `localStorage` token manager (`token.js`), note colour palette (`noteColors.js`), and Web Audio/Speech synthesis (`alarmSound.js`). |

---

## 5. How to Connect Frontend to Backend

This frontend connects to the companion Spring Boot backend (`https://github.com/ashishsrivastava1712/fundoo-backend`). Follow these steps to wire both applications together locally:

### Step 1: Start `fundoo-backend` on Port `8080`
1. Clone `fundoo-backend`, switch to `develop`, and ensure MySQL (`3306`), Redis (`6379`), ActiveMQ (`61616`), and RabbitMQ (`5672`) are running:
   ```bash
   git clone https://github.com/ashishsrivastava1712/fundoo-backend.git
   cd fundoo-backend
   git checkout develop
   # Windows
   .\mvnw.cmd spring-boot:run
   # macOS / Linux
   ./mvnw spring-boot:run
   ```
2. Verify the backend is reachable:
   ```bash
   curl http://localhost:8080/actuator/health
   # Expected: {"status":"UP"}
   ```
3. Confirm `CorsConfig.java` in `fundoo-backend` permits `http://localhost:5173` (pre-configured by default):
   ```java
   registry.addMapping("/**")
           .allowedOrigins("http://localhost:5173", "http://localhost:3000")
           .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
           .allowedHeaders("*")
           .allowCredentials(true);
   ```

### Step 2: Configure `.env` in `fundoo-frontend`
1. In the root of `fundoo-frontend`, copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Ensure `.env` points to the backend host and port **without** a trailing `/api`:
   ```env
   VITE_API_BASE_URL=http://localhost:8080
   ```
   > **Why no `/api`?** Every service function in `src/services/` already prefixes paths with `/api/users/...`, `/api/notes/...`, `/api/labels/...`, and `/api/reminders/...`.

### Step 3: Launch `fundoo-frontend` on Port `5173`
```bash
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

### Step 4: How JWT Auth & Email Links Stay in Sync
- **Token Injection:** `src/utils/apiClient.js` reads the stored JWT via `getToken()` and sets `Authorization: Bearer <token>` on every API request automatically.
- **Session Expiry (`401`):** If the backend rejects a token (expired or blacklisted in Redis after logout), `apiClient.js` clears the token via `removeToken()` and redirects to `/login` (excluding public auth endpoints like `/api/users/login`, `/api/users/forgot-password`, and `/api/users/reset-password`).
- **Email Verification Links:** Backend sends verification emails linking to `${app.frontend.url}/verify-email?token=<jwt>` (default `http://localhost:5173/verify-email?token=...`), which `VerifyEmailPage` automatically validates against `GET /api/users/verify-email?token=<jwt>`.

### Step 5: Connection Troubleshooting

| Issue | Root Cause | Solution |
| :--- | :--- | :--- |
| Console error: `VITE_API_BASE_URL is not defined` | Missing `.env` file or dev server not restarted after creating `.env` | Create `.env` with `VITE_API_BASE_URL=http://localhost:8080` and restart `npm run dev` |
| CORS blocked in browser DevTools | Frontend running on a port other than `5173` or `3000` | Run Vite on default port `5173` or add your origin to `CorsConfig.java` in `fundoo-backend` |
| Requests hitting `/api/api/...` (`404`) | `.env` contains `http://localhost:8080/api` | Remove `/api` so `.env` is `VITE_API_BASE_URL=http://localhost:8080` |
| Network error / `ERR_CONNECTION_REFUSED` | Backend not running on port `8080` | Start `fundoo-backend` and verify `http://localhost:8080/actuator/health` |
| Endless redirect to `/login` | Stale or blacklisted token in `localStorage` | Log in again; `apiClient.js` automatically clears invalid tokens on `401` |

---

## 6. Complete Project Structure

```text
fundoo-frontend/
├── .env.example
├── eslint.config.js
├── index.html
├── package.json
├── vite.config.js
├── public/
│   ├── favicon.svg
│   └── icons.svg
└── src/                                         (28 colocated test files + shared setup)
    ├── App.jsx
    ├── App.test.jsx
    ├── App.css
    ├── index.css
    ├── main.jsx
    ├── assets/
    │   ├── hero.png
    │   ├── react.svg
    │   └── vite.svg
    ├── components/                              (6 source files → 6 test files)
    │   ├── AlarmModal.jsx / AlarmModal.test.jsx
    │   ├── ColorPicker.jsx / ColorPicker.test.jsx
    │   ├── Navbar.jsx / Navbar.test.jsx
    │   ├── NoteCard.jsx / NoteCard.test.jsx
    │   ├── ProtectedRoute.jsx / ProtectedRoute.test.jsx
    │   └── SearchBar.jsx / SearchBar.test.jsx
    ├── hooks/                                   (1 source file → 1 test file)
    │   └── useReminderAlarm.js / useReminderAlarm.test.js
    ├── layouts/                                 (1 source file → 2 test files)
    │   ├── AppLayout.jsx / AppLayout.test.jsx
    │   └── LabelEditFlow.test.jsx
    ├── pages/                                   (8 source files → 9 test files)
    │   ├── ArchivePage.jsx / ArchivePage.test.jsx
    │   ├── DashboardPage.jsx / DashboardPage.test.jsx
    │   ├── ForgotPasswordPage.jsx / ForgotPasswordPage.test.jsx
    │   ├── LoginPage.jsx / LoginPage.test.jsx
    │   ├── RegisterPage.jsx / RegisterPage.test.jsx
    │   ├── ReminderPage.jsx / ReminderPage.test.jsx
    │   ├── ReminderFlow.test.jsx
    │   ├── TrashPage.jsx / TrashPage.test.jsx
    │   └── VerifyEmailPage.jsx / VerifyEmailPage.test.jsx
    ├── router/                                  (1 source file → 1 test file)
    │   └── AppRoutes.jsx / AppRoutes.test.jsx
    ├── services/                                (4 source files → 4 test files)
    │   ├── authService.js / authService.test.js
    │   ├── labelService.js / labelService.test.js
    │   ├── noteService.js / noteService.test.js
    │   └── reminderService.js / reminderService.test.js
    ├── test/                                    (Shared Vitest test harness)
    │   └── setup.js
    └── utils/                                   (4 source files → 4 test files)
        ├── alarmSound.js / alarmSound.test.js
        ├── apiClient.js / apiClient.test.js
        ├── noteColors.js / noteColors.test.js
        └── token.js / token.test.js
```

---

## 7. Test Folders & Complete Test Suite Inventory

### Explicit Test Coverage Status
- **Are test folders and test files present?** **YES.**
- **Location:** Colocated in **every single source folder under `src/`** plus the shared Vitest setup file in **`src/test/setup.js`** (on the `develop` branch).
- **1-to-1 Coverage:** **100% of functional modules** across all **8 `src/` folders** have dedicated `.test.js` / `.test.jsx` test files (**28 test files total**, including 2 end-to-end UI flow suites `LabelEditFlow.test.jsx` and `ReminderFlow.test.jsx`).
- **Verified Test Run:** **28 / 28 test files passing — 142 / 142 tests passing** (`vitest run`), and production build (`vite build`) verified clean.

### 7.1 Test Folder Summary Table

| # | Folder | Test Files Present? | Source Modules | Test Files | Coverage Focus |
| :-: | :--- | :---: | :-: | :-: | :--- |
| 1 | `src/` *(root)* | Yes | 1 (`App.jsx`) | 1 | Root application mount & router rendering |
| 2 | `src/components/` | Yes | 6 | 6 | Every reusable UI component & route guard |
| 3 | `src/hooks/` | Yes | 1 | 1 | Reminder polling hook, timers, notifications, audio/speech triggers |
| 4 | `src/layouts/` | Yes | 1 | 2 | Workspace layout chrome, sidebar label CRUD, and full label edit flow |
| 5 | `src/pages/` | Yes | 8 | 9 | Every public & protected page + end-to-end reminder workflow |
| 6 | `src/router/` | Yes | 1 | 1 | Public routes, protected route redirects, fallback routing |
| 7 | `src/services/` | Yes | 4 | 4 | Exact HTTP methods, URLs, payloads, and responses across all 4 API services |
| 8 | `src/utils/` | Yes | 4 | 4 | Axios interceptors, `localStorage` token helpers, colour palette, audio/speech utilities |
| 9 | `src/test/` | Setup | — | `setup.js` | Registers `@testing-library/jest-dom/vitest` matchers & automatic `cleanup()` |
| | **Total** | **All 8 Folders + Setup** | **26** | **28** | **142 Passing Tests (100% Module Parity)** |

### 7.2 Complete File-by-File Test Inventory (All 28 Test Files)

#### Root (`src/`)
| Test File | Covers Module | What It Verifies |
| :--- | :--- | :--- |
| `src/App.test.jsx` | `App.jsx` | Renders root `App` and delegates routing to `AppRoutes` |

#### Components (`src/components/`)
| Test File | Covers Module | What It Verifies |
| :--- | :--- | :--- |
| `AlarmModal.test.jsx` | `AlarmModal.jsx` | Renders alarm note title/description/time, dismiss button, backdrop click, empty/null state |
| `ColorPicker.test.jsx` | `ColorPicker.jsx` | Renders all 7 colour swatches, highlights selected colour, invokes `onSelect` callback |
| `Navbar.test.jsx` | `Navbar.jsx` | Displays user initials/profile dropdown, integrates `SearchBar`, triggers menu toggle and logout |
| `NoteCard.test.jsx` | `NoteCard.jsx` | Renders note content/colour/labels/reminder, inline editing, pin/archive/trash/delete, label picker, reminder form |
| `ProtectedRoute.test.jsx` | `ProtectedRoute.jsx` | Renders protected children when JWT exists; redirects to `/login` when unauthenticated |
| `SearchBar.test.jsx` | `SearchBar.jsx` | Controlled search input updates, placeholder rendering, clear button interaction |

#### Custom Hooks (`src/hooks/`)
| Test File | Covers Module | What It Verifies |
| :--- | :--- | :--- |
| `useReminderAlarm.test.js` | `useReminderAlarm.js` | Initial & 10s interval polling, firing due reminders once, audio/speech/Notification calls, dismiss handler |

#### Layouts (`src/layouts/`)
| Test File | Covers Module | What It Verifies |
| :--- | :--- | :--- |
| `AppLayout.test.jsx` | `AppLayout.jsx` | Loads user profile and labels, sidebar navigation links, mobile drawer toggle, logout flow, alarm modal integration |
| `LabelEditFlow.test.jsx` | `AppLayout.jsx` *(flow)* | End-to-end sidebar label creation, inline rename, validation (empty/duplicate/length), and deletion |

#### Pages (`src/pages/`)
| Test File | Covers Module | What It Verifies |
| :--- | :--- | :--- |
| `ArchivePage.test.jsx` | `ArchivePage.jsx` | Fetches archived notes, live search filtering, unarchive, edit, and move-to-trash actions |
| `DashboardPage.test.jsx` | `DashboardPage.jsx` | Fetches active notes, note composer with colour picker, `All`/`Pinned`/`Others` tabs, label & search filtering, CRUD actions |
| `ForgotPasswordPage.test.jsx` | `ForgotPasswordPage.jsx` | Step 1 OTP request, Step 2 OTP + new password reset, validation & API error handling |
| `LoginPage.test.jsx` | `LoginPage.jsx` | Credential submission, token storage, redirect to `/dashboard`, error feedback on failed login |
| `RegisterPage.test.jsx` | `RegisterPage.jsx` | Registration form validation, `registerUser` submission, verification prompt, error handling |
| `ReminderPage.test.jsx` | `ReminderPage.jsx` | Lists scheduled reminders, creates reminder for unscheduled note, edits & deletes reminders |
| `ReminderFlow.test.jsx` | `ReminderPage.jsx` *(flow)* | End-to-end reminder scheduling, past-time validation, rescheduling, and removal |
| `TrashPage.test.jsx` | `TrashPage.jsx` | Fetches trashed notes, restores notes, permanent delete confirmation and execution |
| `VerifyEmailPage.test.jsx` | `VerifyEmailPage.jsx` | Reads `?token=...` query param, displays loading/success/error states, handles missing token |

#### Router (`src/router/`)
| Test File | Covers Module | What It Verifies |
| :--- | :--- | :--- |
| `AppRoutes.test.jsx` | `AppRoutes.jsx` | Resolves public routes (`/login`, `/register`, `/forgot-password`, `/verify-email`), guards protected routes, redirects unknown paths |

#### Services (`src/services/`)
| Test File | Covers Module | What It Verifies |
| :--- | :--- | :--- |
| `authService.test.js` | `authService.js` | Verifies all 7 auth endpoints (`register`, `login`, `me`, `logout`, `forgot-password`, `reset-password`, `verify-email`) |
| `labelService.test.js` | `labelService.js` | Verifies all 6 label endpoints (CRUD + assign/remove label on note) |
| `noteService.test.js` | `noteService.js` | Verifies all 7 note endpoints (list, create, update, pin, archive, trash, delete) |
| `reminderService.test.js` | `reminderService.js` | Verifies all 4 reminder endpoints (list, create, update, delete) |

#### Utilities (`src/utils/`)
| Test File | Covers Module | What It Verifies |
| :--- | :--- | :--- |
| `alarmSound.test.js` | `alarmSound.js` | Tests Web Audio API oscillator chime (`playAlarmSound`), Speech Synthesis (`speakAlert`), and graceful fallback when APIs are unavailable |
| `apiClient.test.js` | `apiClient.js` | Verifies `Authorization: Bearer <token>` request interceptor, `401` logout/redirect on protected calls, and passthrough on public auth calls |
| `noteColors.test.js` | `noteColors.js` | Validates all 7 colour palette entries, keys, labels, and hex values |
| `token.test.js` | `token.js` | Tests `setToken`, `getToken`, `removeToken`, and `hasToken` against `localStorage` |

---

## 8. Application Routing

Defined in `src/router/AppRoutes.jsx`:

| Path | Access | Component | Description |
| :--- | :--- | :--- | :--- |
| `/register` | Public | `RegisterPage` | Create a new user account |
| `/login` | Public | `LoginPage` | Sign in and obtain a JWT |
| `/forgot-password` | Public | `ForgotPasswordPage` | Two-step OTP request and password reset |
| `/verify-email` | Public | `VerifyEmailPage` | Verify user email via `?token=...` query parameter |
| `/dashboard` | Protected (`AppLayout`) | `DashboardPage` | Active notes composer, filters, labels, and note grid |
| `/reminders` | Protected (`AppLayout`) | `ReminderPage` | Scheduled reminders management and new reminder scheduling |
| `/archive` | Protected (`AppLayout`) | `ArchivePage` | Archived notes list with unarchive, edit, and trash actions |
| `/trash` | Protected (`AppLayout`) | `TrashPage` | Trashed notes list with restore and permanent delete actions |
| `*` | Fallback | Redirect | Redirects unmatched paths to `/register` |

---

## 9. API Integration Reference

All backend requests flow through `src/utils/apiClient.js` (`baseURL = import.meta.env.VITE_API_BASE_URL`):

### Auth Service (`src/services/authService.js`)
- `POST /api/users/register` — Register a new user
- `POST /api/users/login` — Authenticate and retrieve JWT
- `GET /api/users/me` — Retrieve authenticated user profile
- `POST /api/users/logout` — Invalidate the current session token
- `POST /api/users/forgot-password` — Request a 6-digit password-reset OTP
- `POST /api/users/reset-password` — Reset password using email, OTP, and new password
- `GET /api/users/verify-email?token=<token>` — Verify user email address

### Note Service (`src/services/noteService.js`)
- `GET /api/notes` — Fetch all notes for the authenticated user
- `POST /api/notes` — Create a new note
- `PUT /api/notes/:noteId` — Update note title, description, and colour
- `PATCH /api/notes/:noteId/pin` — Toggle pinned status
- `PATCH /api/notes/:noteId/archive` — Toggle archived status
- `PATCH /api/notes/:noteId/trash` — Move note to trash or restore from trash
- `DELETE /api/notes/:noteId` — Permanently delete a note

### Label Service (`src/services/labelService.js`)
- `GET /api/labels` — Fetch all user labels
- `POST /api/labels` — Create a new label
- `PUT /api/labels/:labelId` — Rename an existing label
- `DELETE /api/labels/:labelId` — Delete a label
- `POST /api/labels/:labelId/notes/:noteId` — Assign a label to a note
- `DELETE /api/labels/:labelId/notes/:noteId` — Remove a label from a note

### Reminder Service (`src/services/reminderService.js`)
- `GET /api/reminders` — Fetch all scheduled reminders
- `POST /api/reminders` — Schedule a new reminder for a note
- `PUT /api/reminders/:reminderId` — Update a reminder's scheduled time
- `DELETE /api/reminders/:reminderId` — Delete a scheduled reminder

---

## 10. Prerequisites & Setup Instructions

### Prerequisites
- **Node.js** `20.19+` or `22.12+` (with `npm`)
- A running instance of **`fundoo-backend`** at `http://localhost:8080`

### Setup
1. **Clone the repository and switch to `develop`**
   ```bash
   git clone https://github.com/ashishsrivastava1712/fundoo-frontend.git
   cd fundoo-frontend
   git checkout develop
   ```
2. **Install dependencies**
   ```bash
   npm install
   ```
3. **Create `.env`**
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_API_BASE_URL=http://localhost:8080
   ```

---

## 11. Execution Steps

```bash
# Start development server with Hot Module Replacement (http://localhost:5173)
npm run dev

# Build optimized production bundle (outputs to dist/)
npm run build

# Preview production build locally
npm run preview

# Run ESLint across the codebase
npm run lint
```

---

## How to Clone, Set Up & Run (For Other Users)

Anyone cloning this repository onto a new machine (reviewers, teammates, or contributors) can get up and running in a few minutes:

### 1. Check Prerequisites
- **Git** (`git --version`)
- **Node.js 20.19+ or 22.12+** and **npm** (`node -v && npm -v`)
- Running **`fundoo-backend`** server on `http://localhost:8080` *(not required to run the 142 automated Vitest tests!)*

### 2. Clone the Repository
```bash
# Option A: HTTPS (recommended for quick cloning)
git clone https://github.com/ashishsrivastava1712/fundoo-frontend.git
cd fundoo-frontend

# Option B: SSH (if you have GitHub SSH keys configured)
git clone git@github.com:ashishsrivastava1712/fundoo-frontend.git
cd fundoo-frontend
```
*(If you plan to submit changes via Pull Request, click **Fork** on GitHub first and clone your forked repository URL instead.)*

### 3. Switch to the Code Branch (`develop`)
> **Important:** The default `main` branch contains only the project documentation (`README.md`). All application source code and automated tests live on the **`develop`** branch.

```bash
git fetch --all
git checkout develop
```

### 4. Configure Your Local Machine
1. Install all npm packages:
   ```bash
   npm install
   ```
2. Create your own local `.env` file from `.env.example`:
   ```bash
   # macOS / Linux / Git Bash
   cp .env.example .env

   # Windows PowerShell
   Copy-Item .env.example .env
   ```
   Ensure `.env` points to your backend URL (without `/api`):
   ```env
   VITE_API_BASE_URL=http://localhost:8080
   ```

### 5. Run Tests & Start the Application
```bash
# 1. Run all 28 test files (142 Vitest + React Testing Library tests)
npm test

# 2. Start the Vite development server on http://localhost:5173
npm run dev

# 3. Verify production bundle build
npm run build
```
**IDE Setup (VS Code / WebStorm):** Open the cloned `fundoo-frontend` folder after switching to `develop`, run `npm install`, and start `npm run dev` in the integrated terminal.

**Verify:** Open **`http://localhost:5173`** in your browser to register/login against your running `fundoo-backend`.

### 6. Common First-Time Setup Tips
- **Don't see `src/` after cloning?** Run `git checkout develop` — you are still on the documentation-only `main` branch.
- **Port conflict (`8080` or `5173` already in use)?** Stop the process occupying the port or override the port locally before starting.
- **Permission error on `./mvnw` (macOS/Linux)?** Run `chmod +x mvnw` once before executing `./mvnw`.

---

## How to Start the Application

Quick-start checklist to launch **Fundoo Notes Frontend** locally:

### Step 1: Clone & Switch to `develop`
```bash
git clone https://github.com/ashishsrivastava1712/fundoo-frontend.git
cd fundoo-frontend
git checkout develop
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Create `.env` Pointing to the Backend
```bash
cp .env.example .env
```
Verify `.env` contains:
```env
VITE_API_BASE_URL=http://localhost:8080
```
*(Ensure `fundoo-backend` is already running on `http://localhost:8080`.)*

### Step 4: Start the Vite Development Server
```bash
npm run dev
```

### Step 5: Open in Your Browser
Navigate to **`http://localhost:5173`**:
- Register a new account at `/register` (or log in at `/login`)
- After signing in, you are redirected to `/dashboard` where you can create, colour-code, label, archive, trash, and set real-time reminder alarms on notes.

*(For a production preview build, run `npm run build` followed by `npm run preview`.)*

---

## 12. Testing Instructions

Vitest is configured in `vite.config.js` with `environment: 'jsdom'` and `setupFiles: './src/test/setup.js'`.

```bash
# Run all 28 test files (142 tests) once
npm test

# Run Vitest in watch mode during development
npx vitest

# Run tests for a specific folder
npx vitest run src/components
npx vitest run src/pages
npx vitest run src/services
npx vitest run src/utils

# Run a single test file
npx vitest run src/components/NoteCard.test.jsx
```

---

## 13. Author

**Ashish Srivastava**
- GitHub: https://github.com/ashishsrivastava1712
- Frontend Repo: https://github.com/ashishsrivastava1712/fundoo-frontend
- Companion Backend Repo: https://github.com/ashishsrivastava1712/fundoo-backend
