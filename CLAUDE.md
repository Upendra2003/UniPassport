# Adaptive Digital Passport — CLAUDE.md

## Project Overview
Hackathon project: a biometric digital passport system.
- **Frontend**: React Native 0.81.5 / React 19 / Expo SDK 54, Expo Router 6.x (file-based), NativeWind 4.x, Zustand, TanStack Query, Axios
- **Backend**: Flask 3, MongoDB Atlas (pymongo), PyJWT, bcrypt, Ed25519 (cryptography)
- **Auth**: JWT access + refresh tokens; tokens persisted in expo-secure-store

## Repository Layout
```
ise hackathon/
├── adaptive-passport/    # RN Expo app
│   ├── app/              # Expo Router screens
│   │   ├── (auth)/       # register, login, face-capture, fingerprint
│   │   └── (main)/       # home dashboard
│   ├── stores/           # authStore.ts (Zustand)
│   ├── services/         # api.ts, authService.ts, biometricService.ts
│   ├── components/ui/    # Button, Input, Card
│   └── constants/        # colors.ts
└── backend/
    ├── app/
    │   ├── models/        # user.py, passport.py
    │   ├── routes/        # auth.py, biometric.py
    │   ├── services/      # jwt_service.py, biometric_service.py
    │   └── utils/         # crypto.py (Ed25519, SHA-256)
    ├── config.py
    └── run.py
```

## Key Conventions
- **Colors**: navy `#0F2D5C`, primary blue `#1D4ED8`, teal `#14B8A6` — use `Colors` from `constants/colors.ts`
- **Styling**: NativeWind / StyleSheet.create; no inline styles on hot paths
- **No raw images stored**: face images → SHA-256 hex only; fingerprint device tokens → SHA-256
- **Passport ID format**: `CC-O-XXXXX` (e.g. `IN-O-A7K29`)
- **API base URL**: `EXPO_PUBLIC_API_URL` env var (`.env` in adaptive-passport/)
- **Token storage**: always via `expo-secure-store`, never AsyncStorage

## Backend Environment Variables
Set in `backend/.env` (copy from `.env.example`):
- `MONGO_URI` — MongoDB Atlas connection string
- `JWT_SECRET` — long random string
- `JWT_ACCESS_EXPIRES` — seconds (default 3600)
- `JWT_REFRESH_EXPIRES` — seconds (default 2592000)

## Running the Project

### Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt
copy .env.example .env         # then edit MONGO_URI + JWT_SECRET
python run.py                  # starts on :5000
```

### Frontend
```bash
cd adaptive-passport
npm install
npx expo start                 # scan QR with Expo Go
```

Physical device: change `EXPO_PUBLIC_API_URL` in `.env` to your LAN IP (find with `ipconfig`).

## API Endpoints Summary
| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | /auth/register | — | Create user + passport |
| POST | /auth/login | — | Get JWT pair |
| POST | /auth/refresh | — | Rotate access token |
| POST | /auth/logout | — | Blacklist refresh token |
| POST | /biometric/face | Bearer | Enroll face (SHA-256 hash) |
| POST | /biometric/fingerprint | Bearer | Enroll fingerprint token |

## Phase 2 Planned (not yet built)
- Travel history / GTC stamps
- QR-code based passport verification flow
- Offline mode with signed passport cache
- Push notifications for passport status updates
