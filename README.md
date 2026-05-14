# Adaptive Digital Passport

A hackathon project — a biometric digital passport system built with React Native (Expo) on the frontend and Flask on the backend, backed by MongoDB Atlas.

---

## Architecture

```
ise hackathon/
├── adaptive-passport/   # React Native Expo app (TypeScript)
└── backend/             # Flask 3 REST API (Python)
```

### Stack
| Layer | Technology |
|---|---|
| Mobile | React Native · Expo SDK 51 · Expo Router (file-based) |
| State | Zustand + expo-secure-store |
| Data fetching | TanStack React Query + Axios |
| Styling | NativeWind (Tailwind for RN) + react-native-reanimated |
| Biometrics | expo-camera · expo-face-detector · expo-local-authentication |
| Backend | Flask 3 · pymongo · bcrypt · PyJWT |
| Database | MongoDB Atlas |
| Auth | JWT (access + refresh tokens) |
| Crypto | Ed25519 digital signatures (cryptography library) |

---

## Color Scheme

| Token | Hex | Usage |
|---|---|---|
| `navy` | `#0F2D5C` | App background, headers |
| `primary` | `#1D4ED8` | Buttons, links, highlights |
| `teal` | `#14B8A6` | Face-capture oval overlay |
| `success` | `#10B981` | Confirmation states |
| `white` | `#FFFFFF` | Card bodies |

---

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.11+
- Expo Go app on your phone (or Android/iOS simulator)
- MongoDB Atlas account (free tier works)

---

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env
# Edit .env — set MONGO_URI and JWT_SECRET

# Run dev server
python run.py
```

The API will be available at `http://localhost:5000`.

---

### Frontend Setup

```bash
cd adaptive-passport

# Install dependencies
npm install

# Set API URL (already set to localhost:5000 in .env)
# For physical device, replace localhost with your machine's LAN IP

# Start Expo dev server
npx expo start
```

Then scan the QR code with **Expo Go** (Android) or the Camera app (iOS).

---

## API Reference

### Auth

| Method | Route | Body | Description |
|---|---|---|---|
| POST | `/auth/register` | `{ fullName, email, password, dateOfBirth, nationality, phone }` | Register new user, creates passport |
| POST | `/auth/login` | `{ email, password }` | Login, returns JWT pair |
| POST | `/auth/refresh` | `{ refreshToken }` | Rotate access token |
| POST | `/auth/logout` | `{ refreshToken }` | Blacklist refresh token |

### Biometric

> All biometric endpoints require `Authorization: Bearer <token>`

| Method | Route | Body | Description |
|---|---|---|---|
| POST | `/biometric/face` | `{ imageBase64 }` | SHA-256 hash face image, store hash |
| POST | `/biometric/fingerprint` | `{ deviceToken }` | Store hashed device-bound token |

---

## App Screens

```
index.tsx           → redirects based on auth state
(auth)/register     → full registration form with validation
(auth)/login        → email/password + biometric quick-login
(auth)/face-capture → live camera, face detection, auto-capture
(auth)/fingerprint  → animated fingerprint enrollment
(main)/home         → passport card + quick actions dashboard
```

---

## Security Notes

- Passwords hashed with **bcrypt** (12 rounds)
- Face images are **never stored** — only SHA-256 hash
- Fingerprint device tokens are also **hashed** before storage
- Tokens stored in **expo-secure-store** (hardware-backed on device)
- Refresh tokens are **blacklisted on logout**
- Ed25519 key pair generation ready for passport digital signatures

---

## Passport ID Format

Generated on registration: `CC-O-XXXXX`  
Example: `IN-O-A7K29` (India, Ordinary, random alphanumeric suffix)

---

## Project Structure

```
adaptive-passport/
├── app/
│   ├── _layout.tsx              Root layout (QueryClient + hydration)
│   ├── index.tsx                Auth guard redirect
│   ├── (auth)/
│   │   ├── register.tsx
│   │   ├── login.tsx
│   │   ├── face-capture.tsx
│   │   └── fingerprint.tsx
│   └── (main)/
│       └── home.tsx
├── stores/
│   └── authStore.ts             Zustand + SecureStore persistence
├── services/
│   ├── api.ts                   Axios instance + interceptors
│   ├── authService.ts
│   └── biometricService.ts
├── components/ui/
│   ├── Button.tsx
│   ├── Input.tsx
│   └── Card.tsx
└── constants/
    └── colors.ts

backend/
├── app/
│   ├── __init__.py              Flask factory + CORS + MongoDB
│   ├── models/
│   │   ├── user.py
│   │   └── passport.py
│   ├── routes/
│   │   ├── auth.py
│   │   └── biometric.py
│   ├── services/
│   │   ├── jwt_service.py
│   │   └── biometric_service.py
│   └── utils/
│       └── crypto.py
├── config.py
├── requirements.txt
└── run.py
```

---

## Running Both Together

```bash
# Terminal 1 — Backend
cd backend && python run.py

# Terminal 2 — Frontend
cd adaptive-passport && npx expo start
```

For a **physical device**, update `.env`:
```
EXPO_PUBLIC_API_URL=http://192.168.x.x:5000
```
(Replace with your machine's local IP — run `ipconfig` on Windows to find it.)
