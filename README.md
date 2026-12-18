# GeoTag Attendance

A working, responsive prototype based on `attendance-system-plan.md`.

## Run

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Use the account menu in the faculty sidebar to switch to the student experience.

## Included

- Faculty overview with live session totals and recent check-ins
- Session creation, session closing, roster search, and CSV export
- Review queue with mandatory notes for manual decisions
- Student class schedule and attendance history
- One-time foreground browser geolocation with a fresh-reading request
- Live in-app camera capture; no gallery picker or background tracking
- Location freshness, distance, accuracy, and session checks
- Recorded, needs-review, and try-again outcomes with plain-language explanations
- Correction requests and locally persisted prototype state
- Explicit demo evidence controls for testing without campus hardware
- Unit tests for the decision rules

## Faculty roster and attendance workflow

- Faculty can upload a CSV roster for a selected course. Include `name` and `roll_number` columns; `email` is optional. The roster is stored in this browser and an upload replaces the selected course roster after confirmation.
- Check-ins are mapped to the roster by roll number. A student who is not listed for the active course cannot submit attendance from the demo student view.
- Faculty can set the class geofence coordinates manually or use the device's current location when opening a session. Indoor GPS can be inaccurate, so uncertain readings remain available for faculty review.
- The online/offline badge reports the device's network state. This prototype has no server connection or cross-device sync; attendance data remains local to the browser.
- The faculty assistant answers a few attendance questions from local data. It is a rule-based prototype, not an LLM. Selfies are captured as evidence for review; the app does not perform face matching or biometric identity verification.

## Prototype boundaries

This is the **test-data prototype phase**, not a production attendance system. State is stored in this browser. The demo evidence buttons are deliberate testing aids and must not ship in production. There is no real face match, liveness/PAD, app integrity, institution login, backend authorization, challenge service, private object storage, or audit database.

Before a live pilot, implement the server-side architecture in the plan: institutional SSO, short-lived single-use challenges, per-record authorization, idempotent server persistence, private evidence storage, an institution-approved verification provider, append-only audit events, retention/deletion jobs, staff MFA, and an alternative attendance path. A browser geolocation reading or a client-side decision is not a security boundary.

## Commands

- `npm run dev` — development server
- `npm run build` — type-check and production build
- `npm test` — attendance rule tests
- `npm run preview` — preview the production build

## Android APK

The `android/` directory contains the Capacitor Android wrapper. With a JDK and Android SDK installed, run:

```sh
npm install
npm run android:build
```

The installable debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. It is signed with Android's development debug key and is intended for testing, not Play Store distribution.

Other Android commands:

- `npm run android:sync` — rebuild the web assets and copy them into the native project
- `npm run android:open` — open the native project in Android Studio
- `npm run android:add` — regenerate the platform only when the `android/` directory is absent

The APK uses Android 8.0 (API 26) or newer. Camera and precise/coarse location are requested only during student check-in; there is no background-location permission. The native manifest disables cleartext traffic and Android backup of prototype attendance data. Android safe-area insets are included for status bars, navigation bars, and display cutouts.

Camera and precise geolocation require a secure context (`localhost` or HTTPS) and user permission. No location is requested until the student begins check-in.
