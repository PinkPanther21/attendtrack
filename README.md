# AttendTrack

**AttendTrack** is a mobile app for university students built with **React Native (Expo + TypeScript)** and **Firebase (Authentication + Cloud Firestore)**. It tracks attendance per subject, calculates exact attendance percentages, and shows how many classes you can still miss (**Leave Allowance**) or must attend to recover (**Required Attendance**).

---

## Quick Setup Guide

### Prerequisites
- [Node.js](https://nodejs.org/) (LTS recommended, e.g. v20+)
- **Expo Go** app installed on your Android/iOS phone (or Android Studio Emulator)
- A free [Firebase](https://console.firebase.google.com/) account

---

### Step 1: Extract & Install Dependencies

Unzip the project folder, open a terminal inside `attendtrack`, and run:

```bash
npm install
```

*(Windows PowerShell note: if `npm` or `npx` is blocked by execution policy, use `npm.cmd` and `npx.cmd` instead.)*

---

### Step 2: Configure Firebase & `.env`

If you are setting up your own Firebase backend:
1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. On Project Overview, click the **Web (`</>`)** icon to register a web app and copy the `firebaseConfig` values.
3. In **Build → Authentication → Sign-in method**, enable **Email/Password**.
4. In **Build → Firestore Database → Create database**, choose **Start in production mode**.
5. Open the Firestore **Rules** tab, paste the contents of [`firestore.rules`](./firestore.rules), and click **Publish**.

Then create your `.env` file in the project root:
- Copy `.env.example` and rename the copy to `.env` (macOS/Linux: `cp .env.example .env`, Windows PowerShell: `Copy-Item .env.example .env`).
- Fill in the 6 values from your Firebase Web app config (or paste the `.env` values shared with you if connecting to an existing project):

```env
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
```

> **Security note:** `.env` is listed in `.gitignore`. Never commit or publicly share your API keys.

---

### Step 3: Run the App

Start the Metro bundler (use `-c` the first time or after editing `.env`):

```bash
npx expo start -c
```

- **On your phone:** Open **Expo Go** and scan the QR code (your phone and computer must be on the same Wi-Fi).
- **On Android Emulator:** Press `a` in the terminal (or run `npx expo start --android`).

---

### Step 4: Quick Testing (Optional)

- **Seed sample subjects & attendance:** Sign in to the app, open the **Settings** tab, and tap **Seed Sample Data** under **Developer Testing Tools** (only visible in development builds).
- **Run unit tests & type check:**
  ```bash
  npm test
  npx tsc --noEmit
  ```

---

### Notes on Class Reminders (Notifications)

Local weekly class reminders use `expo-notifications` with an Android `"Class reminders"` channel. Because Expo Go limits some notification scheduling features, test reminders on a **physical device** using a **development build**:

```bash
npx expo run:android
```

or create a development build via [EAS Build](https://docs.expo.dev/build/introduction/).
