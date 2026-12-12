# Engineering Decisions (`DECISIONS.md`)

1. **Firebase Auth React Native Persistence Type Augmentation (`src/types/firebase-auth.d.ts`):**
   - In `firebase@13.5.0` (`@firebase/auth@1.13.12`), Metro resolves `@firebase/auth` through the `"react-native"` export condition (`dist/rn/index.js`), which exports `getReactNativePersistence`. However, `@firebase/auth/package.json` lists `"types": "./dist/auth-public.d.ts"` before `"react-native"` in its `"exports"` map, so TypeScript does not see `getReactNativePersistence` on `'firebase/auth'`.
   - **Decision:** Keep the exact runtime modular import `getReactNativePersistence` from `'firebase/auth'` in `src/firebase/config.ts` and add a small module augmentation in `src/types/firebase-auth.d.ts` so strict TypeScript checks (`npx tsc --noEmit`) pass without weakening `tsconfig.json`.

2. **Expo SDK 58 `expo-file-system` API (`src/services/exportService.ts`):**
   - Expo SDK 58's `expo-file-system` exposes the modern `File` and `Paths` API (`new File(Paths.cache, filename)` + `file.create({ overwrite: true })` + `await file.write(csv)`) instead of legacy `cacheDirectory` / `writeAsStringAsync`.
   - **Decision:** Use the native SDK 58 `File` and `Paths.cache` API with `expo-sharing`.

3. **Expo SDK 58 `expo-notifications` Behavior & Triggers (`src/services/reminderService.ts`):**
   - SDK 58 `NotificationBehavior` requires `shouldShowBanner` and `shouldShowList`, and weekly triggers use `SchedulableTriggerInputTypes.WEEKLY`.
   - **Decision:** Configured `setNotificationHandler` with `shouldShowBanner: true`, `shouldShowList: true`, `shouldPlaySound: true`, `shouldSetBadge: false`, and mapped ISO weekdays (`1..7`, Mon–Sun) to Expo weekdays (`1..7`, Sun–Sat) using `(d % 7) + 1`.

4. **In-Memory Sorting of Firestore Snapshots (`subjectService.ts`, `attendanceService.ts`):**
   - **Decision:** Sort subjects (`createdAt` ascending, fallback to `name`) and attendance records (`date` descending) in memory inside snapshot listeners instead of relying solely on Firestore `orderBy`. This handles optimistic local writes while `serverTimestamp()` is temporarily `null` and avoids requiring manual Firestore index creation.

5. **Overall Hero Card Zone Threshold (`useSubjectSummaries.ts`):**
   - Individual subjects have their own `requiredPercentage`, while the Home overall card aggregates `totalAttended / totalHeld` across all subjects.
   - **Decision:** Compute the overall hero card's zone using `settings.defaultRequiredPercentage` via `attendanceCalculator.zoneOf` so it stays consistent with the student's baseline target.

6. **Calendar Multi-Dot Density (`CalendarScreen.tsx`):**
   - **Decision:** Cap rendered dots per calendar date cell at 4 (`dots.length < 4`) so cells stay legible when a student has 5+ subjects on one day, while tapping the day opens `DayBottomSheet` showing every subject for that date.

7. **Offline Write Guard (`OfflineBanner.tsx` & screen handlers):**
   - Because Firebase JS SDK on React Native only caches in memory, write actions (`createSubject`, `updateSubject`, `deleteSubjectWithRecords`, `markAttendance`, `deleteAttendanceRecord`, `seedSampleData`) are disabled with clear visual feedback and friendly messages whenever `useNetworkStatus` detects offline state (`isConnected === false || isInternetReachable === false`).

8. **Unconfigured `.env` Guard (`LoginScreen.tsx`):**
   - **Decision:** Expose `isFirebaseConfigured` from `src/firebase/config.ts` and show a non-crashing setup banner on `LoginScreen` when `EXPO_PUBLIC_FIREBASE_*` variables are empty, so developers immediately see what to configure after cloning.

9. **100% Attendance Zone With Small Class Counts (`attendanceCalculator.ts`):**
   - With `permissibleAbsences <= 2`, small class counts at 100% (e.g., `1/1`, `2/2`, `5/5` against a 75% target) evaluate to `0–2` permissible absences and previously showed `WARNING`.
   - **Decision:** Return `'SAFE'` whenever `attended >= held` and `required < 100`, while keeping `permissibleAbsences` exact and displaying `"At 100% — attend next class to build buffer"` when `permissibleAbsences === 0`.

10. **Paper MD3 Theme Roundness (`src/theme/index.ts`):**
   - **Decision:** Keep `roundness: 4` (the MD3 default) so React Native Paper's `<Dialog>` (`7 * roundness = 28px`) renders as a proper card dialog instead of an oversized pill/circle, while custom cards specify explicit `borderRadius` values.
