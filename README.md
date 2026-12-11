# AttendTrack

**AttendTrack** is a cross-platform mobile app for university students built with **React Native (Expo, TypeScript)** and **Firebase (Authentication + Cloud Firestore)**. It tracks attendance per subject, calculates exact attendance percentages, and shows how many classes you can still miss (**Leave Allowance**) or how many consecutive classes you must attend to recover (**Required Attendance**).

## Features

- **Account & Cloud Sync:** Email/password authentication with persistent login across app restarts and real-time Firestore sync (`users/{uid}/subjects` and `users/{uid}/attendance`).
- **One-Tap Daily Marking:** Mark Today's classes as **Present**, **Absent**, **Leave**, or **Cancelled** directly from Home.
- **Smart Zone Indicators:** Clear status badges (**SAFE**, **WARNING**, **DANGER**, **NO DATA**) paired with actionable recovery or allowance messages.
- **Subject Management:** Custom required percentage (1–100%), class weekdays, optional weekly reminder time, and 8-color tags.
- **Calendar & History:** Multi-dot month calendar with subject filtering and bottom-sheet editing for past dates (future dates blocked).
- **Analytics:** Subject attendance bar chart, overall Present/Absent/Leave donut chart, and lowest-to-highest ranking list, readable in both light and dark modes.
- **Settings & CSV Export:** System/Light/Dark theme, "Count leave as present" toggle, master reminder switch, default required percentage, and CSV export (`subject,date,status`) via the native share sheet.
- **Offline Awareness:** Live network status banner and disabled write guards when offline.

## Firebase Setup

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. Add a **Web app** (`</>`) to your Firebase project and copy the configuration keys.
3. In **Build > Authentication > Sign-in method**, enable **Email/Password**.
4. In **Build > Firestore Database**, create a database in **production mode**.
5. Publish the security rules from [`firestore.rules`](./firestore.rules) in the Firestore **Rules** tab (or via Firebase CLI `firebase deploy --only firestore:rules`):
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId}/{document=**} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```
6. Copy `.env.example` to `.env` and fill in your Firebase values:
   ```bash
   cp .env.example .env
   ```
   > **Note:** `.env` is listed in `.gitignore`. Never commit API keys to version control.

## Running the App

Install dependencies:

```bash
npm install
```

Start the Expo development server:

```bash
npx expo start
```

Run unit tests and TypeScript type checking:

```bash
npm test
npx tsc --noEmit
```

### Notifications Note

Local scheduled weekly reminders use `expo-notifications` with an Android `"Class reminders"` channel. Because Expo Go limits some notification scheduling and background capabilities, test reminders on a **physical device** using a **development build**:

```bash
npx expo run:android
```

or build a development client with [EAS Build](https://docs.expo.dev/build/introduction/).
