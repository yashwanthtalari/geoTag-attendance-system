# Project checkpoint

Updated: 2026-12-17

## Current state

- GeoTag Attendance is a working React + Capacitor prototype with student check-in, faculty dashboard, live camera capture, one-time foreground location, and assisted review.
- A project-specific mobile development skill is available at `.agents/skills/capacitor-mobile-app/SKILL.md`.
- Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk` (about 4.9 MB).

## Verified

- `npm run android:build` completed successfully.
- APK signature and package metadata were checked. Package: `com.geotag.attendance`; launch activity: `com.geotag.attendance.MainActivity`.
- `npm test`: 10 tests passed.
- No Android phone or configured emulator was connected, so installing and launching the APK on a device is still unverified.

## Build environment note

- This build requires JDK 21. The machine's default Java is JDK 17, so the successful build used a portable JDK 21 in the temporary directory; that temporary copy may not persist.

## Prototype boundary / next step

- Attendance data is stored locally, and demo evidence controls are present. This APK is for testing, not a production attendance rollout.
- Next: install the APK on an Android phone, launch it, and exercise camera/location check-in and the assisted-review path.

This workspace has no `.git` directory, so this checkpoint is saved as a project file rather than a commit.
