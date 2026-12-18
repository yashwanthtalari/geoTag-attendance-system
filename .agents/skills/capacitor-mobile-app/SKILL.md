---
name: capacitor-mobile-app
description: Build and maintain the GeoTag Attendance Android phone app built with React, Vite, and Capacitor. Use for mobile UI, Android packaging, camera and foreground location behavior, permissions, or device lifecycle work in this repository.
metadata:
  short-description: Mobile app work for GeoTag Attendance
---

# GeoTag Attendance mobile app

Use this skill for the student phone experience and its Android Capacitor shell. The faculty dashboard is a responsive web experience in the same React app.

## Project shape

- React and TypeScript UI lives in `src/`; Vite builds it into `dist/`.
- Capacitor configuration is in `capacitor.config.ts`; the generated Android project is in `android/`.
- `npm run android:sync` builds the web app and syncs Capacitor assets. `npm run android:build` also builds a debug APK with Gradle.
- Keep app behavior in the shared React app unless a requirement needs a native Android capability. Add a Capacitor plugin only for a concrete device need.

## Phone experience

- Check the target screen at a narrow phone width and with the software keyboard open. Keep primary actions reachable, text readable, and dialogs scrollable; avoid horizontal overflow.
- Preserve clear loading, success, retry, and assisted-review paths for camera, location, and network failures.
- Request camera and location only after the student starts the corresponding check-in step. Location is a single foreground reading; do not add background tracking or a gallery upload path.
- Release camera tracks whenever capture ends, the flow closes, or the component unmounts. Do not leave the camera running behind another screen.
- Explain why a device permission is needed before the operating system prompt, and give a usable retry or assisted path when access is denied.

## Android and permissions

- Read `AndroidManifest.xml` and `capacitor.config.ts` before changing native settings. The WebView uses the secure `https` Android scheme for camera and geolocation; preserve this unless there is a specific, verified reason to change it.
- Request only permissions required by the feature being implemented. Avoid background location, broad storage, and unrelated permissions. Keep manifest declarations and runtime permission behavior aligned.
- Test native-only changes in the Android app, since browser preview cannot confirm WebView permission prompts or device behavior. Use `npm run android:build` for a debug APK when a build is requested.
- Do not edit generated `android/app/src/main/assets/public` output as the source of truth; change `src/` and sync again.

## Attendance and data boundaries

- This repository is a local test-data prototype. Attendance state is stored in the browser; demo evidence controls are testing aids. Keep those boundaries clear in UI and documentation.
- Client location, timestamps, and UI decisions are untrusted inputs. Do not describe them as proof or as a security boundary. Production decisions and authorization belong on a server.
- Do not add collection, transmission, or retention of selfies or precise location beyond the specific user-authorized check-in flow.
- Preserve an accessible human review path for uncertain location or device failures; do not turn weak GPS or a permission failure into an automatic absence.

## Finish a change

- Keep Android-specific code small and explain why web APIs or existing Capacitor behavior are insufficient before introducing native code or a dependency.
- For UI changes, review the narrow phone layout as well as the existing desktop dashboard. For Android configuration changes, verify the resulting manifest/configuration and build if the user requested verification.
