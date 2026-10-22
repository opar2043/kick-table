# KickTable ⚽🏆

KickTable is a modern tournament and league management app built with **React Native (Expo)** and **Node.js (Express & MongoDB)**. It allows organizers to manage tournament pools, generate balanced round-robin fixtures, create custom playoff stages (Round of 16, Semi Final, Final), record live scores, and view auto-calculated standings.

---

## ⚡ Quick Start

### 1. Backend

```bash
cd backend
npm install
npm run dev
```

> **Environment (`backend/.env`):**
> ```env
> PORT=5001
> MONGODB_URI=mongodb+srv://...  # Or local mongodb://127.0.0.1:27017/kicktable
> ```

### 2. Frontend

```bash
cd frontend
npm install
npm run start
```

Press **`w`** for Web, or scan the QR code with **Expo Go** on iOS/Android.

> **API Resolution:**  
> The app automatically detects your machine's local IP via Expo for physical devices/emulators. To override, set `EXPO_PUBLIC_API_URL` in `frontend/.env`.

---

## ✨ Features

- **Tournament Pools & Groups:** Organize multi-group tournaments and track overall competition progress.
- **Fixture Generation & Custom Matches:**
  - Automated circle-method round-robin scheduling (single or double rounds).
  - Manual match creation with custom stage labels (**Round of 16**, **Quarter Final**, **Semi Final**, **Final**, etc.).
- **Live Scores & Instant Standings:**
  - Enter scores with an intuitive score stepper.
  - Real-time table calculations: Played, Won, Drawn, Lost, Goal Difference, Points (3-1-0), and recent 5-match form (`W`/`D`/`L`).
  - Automatic **Leader** vs. **Champion** detection.
- **Share Standings:** One-tap export of formatted text standings to WhatsApp, Telegram, or any share sheet.
- **Secure Auth:** Organizer accounts powered by scrypt password hashing and SHA-256 session tokens.

---

## 🛠️ Tech Stack

- **Frontend:** React Native, Expo Router, NativeWind / Tailwind CSS, Lucide Icons, Axios.
- **Backend:** Node.js, Express, MongoDB (Mongoose), crypto (scrypt).
