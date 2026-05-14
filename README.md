# Adaptive Digital Passport

A biometric digital passport system built for the ISE Hackathon 2026.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Mobile App (Expo / RN)                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────┐  │
│  │   Auth   │  │ Passport │  │   Visa   │  │  Profile  │  │
│  │  Screens │  │  Screen  │  │  Wizard  │  │  & GTCS   │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └─────┬─────┘  │
│       │              │              │               │        │
│  ┌────▼──────────────▼──────────────▼───────────────▼────┐  │
│  │          Zustand Stores  +  Axios API Client          │  │
│  └───────────────────────────┬───────────────────────────┘  │
└──────────────────────────────│──────────────────────────────┘
                               │ HTTPS / JWT Bearer
┌──────────────────────────────▼──────────────────────────────┐
│                    Flask 3 REST API                          │
│  /auth  /biometric  /passport  /visa  /profile  /compliance  │
│  ┌──────────────┐  ┌────────────────┐  ┌──────────────────┐ │
│  │  JWT Service │  │ Biometric Svc  │  │ Compliance Engine│ │
│  │  (PyJWT)     │  │ (SHA-256 hash) │  │ + GTCS Engine    │ │
│  └──────────────┘  └────────────────┘  └──────────────────┘ │
│  ┌──────────────┐  ┌────────────────┐                        │
│  │ Flask-Limiter│  │  Marshmallow   │                        │
│  │ (rate limit) │  │  (validation)  │                        │
│  └──────────────┘  └────────────────┘                        │
└──────────────────────────┬──────────────────────────────────┘
                           │
                  ┌────────▼────────┐
                  │  MongoDB Atlas  │
                  │  users          │
                  │  passports      │
                  │  visas          │
                  │  notifications  │
                  └─────────────────┘
```

## Features

| Phase | Feature |
|-------|---------|
| 1 | Auth (register, login, JWT refresh, logout) |
| 2 | Biometrics (face SHA-256, fingerprint token) |
| 3 | Visa application wizard (5 steps, document upload) |
| 4 | Compliance engine + GTCS score (0–100) |
| 5 | Border Mode (fullscreen QR + NFC), Profile page |
| 6 | Rate limiting, input validation, push notifications, error boundary |

## Setup

### Backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
copy .env.example .env   # then fill in MONGO_URI and JWT_SECRET
python run.py             # starts on http://localhost:5000
```

### Frontend

```bash
cd adaptive-passport
npm install

# Create .env
echo "EXPO_PUBLIC_API_URL=http://YOUR_LAN_IP:5000" > .env

npx expo start            # scan QR with Expo Go
```

Find your LAN IP:
- **Windows:** `ipconfig` → IPv4 Address
- **macOS/Linux:** `ifconfig` → inet

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `MONGO_URI` | MongoDB Atlas connection string | `mongodb://localhost:27017/adaptive_passport` |
| `JWT_SECRET` | Long random secret for JWT signing | *(required)* |
| `JWT_ACCESS_EXPIRES` | Access token TTL in seconds | `3600` |
| `JWT_REFRESH_EXPIRES` | Refresh token TTL in seconds | `2592000` |
| `CORS_ORIGINS` | Allowed CORS origins | `*` |
| `RATELIMIT_STORAGE_URI` | Storage for rate limiter | `memory://` |

### Frontend (`adaptive-passport/.env`)

| Variable | Description |
|----------|-------------|
| `EXPO_PUBLIC_API_URL` | Base URL of Flask backend |

## API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | — | Create user + passport (10/hr) |
| POST | `/auth/login` | — | Get JWT pair (5/min rate limit) |
| POST | `/auth/refresh` | — | Rotate access token |
| POST | `/auth/logout` | — | Blacklist refresh token |
| POST | `/biometric/face` | Bearer | Enroll face hash (3/hr) |
| POST | `/biometric/fingerprint` | Bearer | Enroll fingerprint token |
| GET | `/passport/me` | Bearer | Get passport details |
| GET | `/passport/qr/:id` | Bearer | Generate border QR |
| POST | `/compliance/check` | Bearer | Check country compliance |
| POST | `/visa/apply` | Bearer | Submit visa application (10/day) |
| GET | `/visa/list` | Bearer | List all visas |
| GET | `/visa/:id` | Bearer | Get visa details |
| POST | `/visa/upload-document` | Bearer | Upload supporting document |
| DELETE | `/visa/:id/cancel` | Bearer | Cancel pending visa |
| GET | `/profile/me` | Bearer | Get full profile |
| PUT | `/profile/me` | Bearer | Update profile fields |
| GET | `/profile/gtcs` | Bearer | Get GTCS score + breakdown |
| GET | `/profile/travel-history` | Bearer | Get travel stamps |
| POST | `/profile/push-token` | Bearer | Register push notification token |
| GET | `/profile/notifications` | Bearer | List notifications |
| POST | `/profile/notifications/:id/read` | Bearer | Mark notification read |
| DELETE | `/profile/notifications/read-all` | Bearer | Mark all read |
| GET | `/profile/notifications/unread-count` | Bearer | Get unread badge count |
| POST | `/security/alert` | Bearer | Report security event |
| POST | `/errors/report` | — | Report frontend crash |
| GET | `/health` | — | Health check |

## EAS Build Commands

```bash
# Install EAS CLI
npm install -g eas-cli
eas login

# Development build (simulator/device)
eas build --profile development --platform android

# Preview build (internal APK)
eas build --profile preview --platform android

# Production build
eas build --profile production --platform all

# Submit to stores
eas submit --profile production --platform android
```

## Docker (Production)

```bash
cd backend
docker-compose up --build -d
docker-compose logs -f flask-api
docker-compose down
```

## Seeding Demo Data

```bash
cd backend
venv\Scripts\activate   # Windows

python scripts/seed_visas.py           # JP approved, DE pending, AE expired
python scripts/seed_travel_history.py  # travel stamps for JP, DE, AE
```

## Security

- Face images are **never stored** — only SHA-256 hashes
- Tokens stored in **expo-secure-store** (iOS Keychain / Android Keystore)
- Rate limiting: login 5/min · face enroll 3/hr · visa apply 10/day
- Input validation via Marshmallow schemas with structured 422 errors
- JWT access tokens expire in 1 hour; refresh tokens in 30 days
- Refresh tokens blacklisted on logout

## Required Permissions

| Permission | Platform | Reason |
|-----------|----------|--------|
| CAMERA | iOS + Android | Face biometric enrollment |
| USE_BIOMETRIC / USE_FINGERPRINT | Android | Fingerprint authentication |
| Face ID | iOS | Biometric authentication |
| NFC | Android | Border mode NFC tap |
| NOTIFICATIONS | iOS + Android | Visa status and passport expiry alerts |
