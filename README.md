# DSA Visualizer Pro

A premium React + TypeScript + Vite learning app for exploring data structures through narrated, step-by-step visual execution.

This project combines:

- an immersive dark futuristic UI
- guided data structure visualizations
- quick-pick and game-based entry flows
- Firebase Authentication
- Firebase Firestore progress tracking for signed-in users

The goal is to make data structures feel interactive, explainable, and reusable as a learning system rather than a one-off animation demo.

## Highlights

- Step-by-step visualizer with explanations and playback controls
- Homepage with cinematic presentation and dark neon styling
- Quick Select mode for fast entry into supported structures
- Game Mode selector experience
- Auth modal with email/password and Google sign-in
- Persistent auth sessions with Firebase Authentication
- Firestore-backed user progress, streaks, and settings sync
- Reusable architecture for adding more structures and future dashboards

## Supported Structures

### Ready now

- AVL Tree
- Red Black Tree
- Binary Heap
- Queue
- Stack

### Planned / extension-ready

- Trie
- Segment Tree
- Fenwick Tree
- Graph
- Hash Table
- B-Tree

## Core Learning Model

Every operation is converted into a list of snapshots instead of a single end-state animation.

Each snapshot can include:

- full visual state
- highlighted nodes
- operation-specific action tags
- explanation text
- reasoning text
- pseudocode line mapping

This powers the playback system:

- `Previous`
- `Next Step`
- `Auto Play`
- speed control
- progress bar

## Tech Stack

- React 18
- TypeScript
- Vite
- Firebase Authentication
- Firebase Firestore
- CSS with a custom glassmorphism / neon UI system

## Firebase Features

### Authentication

The app currently supports:

- sign up with email + password
- login with email + password
- Google sign-in
- password reset
- persistent login sessions

### Firestore progress layer

Authenticated users get Firestore-backed documents for:

- `users/{uid}`
- `progress/{uid}`
- `settings/{uid}`

The current progress layer tracks:

- last visited structure
- completed structures
- total operations
- successful operations
- failed operations
- current streak
- best streak
- last active date
- synced visualizer settings

## Firestore Data Model

### `users/{uid}`

Stores core profile metadata:

- `uid`
- `email`
- `displayName`
- `photoURL`
- `createdAt`
- `lastLoginAt`

### `progress/{uid}`

Stores learning and usage progress:

- `uid`
- `lastVisitedStructure`
- `completedStructures`
- `totalOperations`
- `successfulOperations`
- `failedOperations`
- `currentStreak`
- `bestStreak`
- `lastActiveDate`
- `updatedAt`

### `settings/{uid}`

Stores synced user preferences:

- `theme`
- `animationSpeed`
- `showColors`
- `showPseudocode`
- `soundEnabled`

## Project Structure

```text
src/
  components/
    AuthModal.tsx
    HomePage.tsx
    IntroScene.tsx
    Navbar.tsx
    ProtectedRoute.tsx
    QuickSelect.tsx
    QuoteToast.tsx
    TreeCanvas.tsx
    UserMenu.tsx
    VisualizerPage.tsx
    GameSelector.tsx

  context/
    AuthContext.tsx

  data/
    avl.ts
    extended.ts
    heap.ts
    placeholders.ts
    redBlack.ts
    registry.ts

  engine/
    helpers.ts

  firebase/
    auth.ts
    config.ts
    firestore.ts

  hooks/
    useAuth.ts
    useQuoteDeck.ts
    useScrollToSection.ts
    useUserProgress.ts

  services/
    userProgressService.ts

  utils/
    layout.ts

  App.tsx
  main.tsx
  styles.css
  types.ts
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Create environment variables

Create a local `.env` file in the project root:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

These values come from your Firebase project settings.

### 3. Run the dev server

```bash
npm run dev
```

### 4. Build for production

```bash
npm run build
```

### 5. Preview the production build

```bash
npm run preview
```

## Available Scripts

- `npm run dev` - start the Vite development server
- `npm run typecheck` - run TypeScript without emitting files
- `npm run build` - typecheck and build for production
- `npm run preview` - preview the production build locally

## Firebase Setup Notes

To run the app with auth and progress sync, make sure Firebase is configured with:

- Authentication enabled
  - Email/Password provider
  - Google provider
- Firestore Database enabled

The code assumes Firestore security rules are scoped so users can only read and write their own documents by `uid`.

## Netlify Deployment

If you deploy the frontend to Netlify, add the Firebase environment variables in:

`Netlify Site Settings -> Environment Variables`

After updating environment variables, trigger a fresh deploy so Vite can rebuild with the correct values.

## UX Notes

- The homepage, selector flows, and visualizer are intentionally kept intact while auth and Firestore act as enhancement layers.
- Progress sync is designed to fail gracefully. If Firestore is unavailable, the UI should not crash.
- Auth and sync feedback reuse the app's existing themed toast system.

## Extending the App

This codebase is set up to grow in a few clean directions:

- add more data structures through the registry
- add saved sessions or dashboards behind protected routes
- persist more user settings
- attach achievements, progress graphs, and practice history
- add richer profile and analytics views using the existing Firebase layer

## Development Notes

- Firebase uses the modular SDK only.
- Auth initialization is safe under Vite HMR.
- Progress and settings logic are isolated into a service layer and a dedicated hook for cleaner scaling.
- The visualizer behavior remains source-of-truth in the existing structure modules and visualizer shell.

## Current Status

This repo currently includes:

- a polished learning-focused UI
- working auth flow
- Firestore-backed progress support
- structure playback and explanation system
- future-ready architecture for profile and dashboard features

## License

No license has been added yet. If you plan to make the repository public, consider adding one explicitly.
