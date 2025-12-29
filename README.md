# Instant Tauri Google OAuth

This project demonstrates Google OAuth authorization integration using **InstantDB** in a **Tauri** (v2) application.

## Prerequisites

Before running, ensure you have the necessary environment set up:

1. **Node.js** or **Bun**:
   - This project was created and tested using [Bun](https://bun.sh/).
   - However, it should work with **npm**, **yarn**, or **pnpm** as well.
2. **Rust & Tauri Dependencies**: Required for compiling the native part.
   - Follow the official guide: [Tauri Prerequisites](https://v2.tauri.app/start/prerequisites/)
   - For Windows, ensure "C++ build tools" are installed via Visual Studio Installer and Rust.

## Installation

Install project dependencies. This project uses `bun`, but you can use your preferred package manager:

```bash
bun install
# or
npm install
```

## Setup & Configuration

### 1. Google Cloud Console
1. Create OAuth client ID with Web application type. 
2. Add the following to **Authorized Javascript Origins**:
   - `http://localhost`
   - `http://localhost:3000` (or another port if changed)
3. Add the following to **Authorized redirect URIs**:
   - `https://api.instantdb.com/runtime/oauth/callback`

### 2. InstantDB Dashboard
1. Go to your project's **Auth** tab.
2. Add a **Google** provider.
3. Configure the **Redirect Origins** for the Google Client:
   - Add `instant-tauri://` as App scheme type (Critical for the desktop app deep link to work)
   - Add `http://localhost:3000` as Web origin type (For local development)

### 3. Environment Variables (.env)

1. Copy the example file `.env.example` to a new file `.env`:
   ```bash
   # Windows PowerShell
   copy .env.example .env
   # or Bash
   cp .env.example .env
   ```

2. Open `.env` and fill in the following fields:

| Variable | Description |
|--------|------|
| `VITE_INSTANT_APP_ID` | Your App ID from [InstantDB Dashboard](https://instantdb.com/dash). |
| `VITE_GOOGLE_CLIENT_ID` | OAuth 2.0 Client ID obtained from [Google Cloud Console](https://console.cloud.google.com/apis/credentials). |
| `VITE_GOOGLE_CLIENT_NAME` | The client name you specified when adding the Google Auth provider in InstantDB (usually `google-web`). |

> **Note**: For production Tauri builds, Deep Links (Schemes) configuration in `tauri.conf.json` might be required to match the `instant-tauri` scheme.

## Running (Development)

To run the application in development mode:

```bash
bun tauri dev
# or
npm run tauri dev
```

This command will:
1. Start the local Vite server (frontend).
2. Compile the Rust part and open the application window.

---

### Tech Stack
- **Tauri v2**
- **Vue 3**
- **TypeScript**
- **InstantDB**
