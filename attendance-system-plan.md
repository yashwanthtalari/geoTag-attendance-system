# GeoTag Attendance: System Plan

## In plain language

Students open the app during a class, take a fresh selfie, and share their phone's location once. The system checks whether the class is open, whether the phone appears to be near the faculty-approved place, and whether the selfie appears to match the enrolled student. Clear cases are recorded automatically. Uncertain cases go to the faculty for review, with a way for the student to explain or request a correction.

The app does not follow students in the background. Location and selfie checks reduce attendance fraud, but neither can prove presence with certainty.

## Product scope and users

- **Student Android app (APK / Play Store):** view today's classes, mark attendance, see a clear result, and request correction.
- **Faculty web dashboard:** create a class session at an approved location, monitor submissions, review exceptions, correct mistakes with a reason, and export a register.
- **Institution administrator:** manage student/faculty accounts, courses, locations, policy settings, and audit reports.
- **Backend service:** enforce permissions and attendance rules, store evidence securely, and keep an auditable record.

## Check-in flow

1. Faculty creates or opens a session for a course, class time, and approved campus location. The session has a start/end time, grace period, location radius, and late policy.
2. Student signs in with an institution account and selects the active class. The server returns a short-lived session challenge.
3. The app explains why it needs location and camera access. After the student taps **Mark attendance**, it requests one fresh foreground location fix and takes a live in-app camera selfie. No gallery upload and no background tracking.
4. The app sends the evidence over HTTPS with the session challenge, account/session token, app-integrity evidence (where available), capture metadata, and a unique submission ID.
5. The server validates the account's course enrollment, session window, challenge freshness, duplicate submissions, location distance and reported accuracy, selfie quality/match/liveness result, and risk signals.
6. The system returns **Recorded**, **Needs review**, or **Try again** with a plain-language reason. Low GPS accuracy, a camera problem, or a failed network request must not silently become an absence.
7. Faculty reviews flagged cases and student correction requests. Any override requires a reason and is recorded in the audit log.

## Decision rules

- **Recorded automatically:** valid enrolled student and open session; fresh location fix inside the configured area with acceptable accuracy; valid one-time challenge; no duplicate/replay; selfie checks meet institution-approved confidence and quality thresholds; no strong risk signal.
- **Needs faculty review:** location near the boundary, poor GPS accuracy, face match/liveness uncertainty, unsupported device/integrity signal, conflict between signals, or a student appeal.
- **Try again / not submitted:** expired session, clearly stale or unusable evidence, invalid challenge, or a correctable camera/location/network problem. Explain the reason and next step.
- Do not let a single signal (mock-location flag, face score, device-integrity verdict, or weak GPS) automatically deny attendance. Use risk tiers and human review.
- Faculty can configure campus location and radius. Start with a pilot and calibrate per site; indoor GPS can drift, and a geofence transition is too coarse and delayed to be the only classroom check.

## Suggested architecture

```text
Student Android app ──HTTPS──> API / attendance service ──> PostgreSQL
      │                             │                         │
      ├─ CameraX selfie ────────────┼─> private object storage│
      ├─ foreground location        ├─> face/PAD provider     │
      └─ Play Integrity (signal)    └─> audit/event log       │
Faculty web dashboard ──HTTPS──────> authenticated API ───────┘
```

- **Android:** Kotlin + Jetpack Compose, layered UI/data/domain structure, CameraX for live capture, and a foreground one-time location request. Cache class details, but queue an offline submission as *Pending* using persistent unique work with retry backoff; have the server validate it when uploaded. An expired session or challenge must not be approved from the device clock alone.
- **Faculty interface:** responsive web app with simple labels, a roster, review queue, clear status colors plus text, and CSV export.
- **Backend:** start as a modular API service with server-side role and per-record authorization; PostgreSQL for users, courses, sessions, locations, decisions, appeals, and audit records. Use private object storage and short-lived scoped upload/download links for selfie files. Keep face/PAD work in an asynchronous worker if the provider is slow.
- **Verification:** use a vetted face-match and presentation-attack-detection (PAD/liveness) service only after an institution approves its accuracy, data handling, cost, and accessibility. Keep provider details behind an interface so the institution can switch or use manual review.
- **Distribution:** pilot through an internal/closed Play testing track or Managed Google Play private app for institution-restricted use. Sign releases, use Play App Signing where applicable, and protect/back up upload credentials separately. Name an owner for app updates and support. After the pilot, use staged production rollouts and monitor crashes and attendance failures; check the current target Android API requirement immediately before release. Use Play Integrity as one risk signal, not as a universal access gate.

## Core records

- **Person / role:** institution ID, course membership, role, account status.
- **Enrolled face reference:** minimum necessary reference data, consent/notice record, enrollment date, version, retention/deletion state. Do not retain raw enrollment images longer than needed to create an approved reference.
- **Location:** campus/site name, coordinates, radius, owner, active dates, change history.
- **Class session:** course, faculty, location, open/close times, grace/late policy, status.
- **Attendance attempt:** student, session, server receipt time, client capture time, location coordinates/accuracy/freshness, selfie object reference, integrity/risk signals, idempotency key, decision and reason codes.
- **Decision and appeal:** original decision, faculty review outcome, reason, reviewer, timestamp, student request and resolution.
- **Audit event:** who viewed evidence or changed a location/session/attendance record, what changed, when, and why.

## Robustness and abuse controls

- Validate every decision on the server. Bind evidence to a random, short-lived, single-use session challenge and integrity request hash; make retries idempotent and reject replayed requests. Request integrity evidence for the check-in action rather than reusing a cached verdict.
- Enforce a unique check-in per student and class session, and return the existing outcome when the same idempotency key is retried. Check authorization for each course/session/evidence object, not only at sign-in.
- Use institution single sign-on where available, short-lived access tokens, staff multi-factor authentication, rate limits, and least-privilege roles. Faculty may access only assigned classes and authorized evidence.
- Use server receipt time as the authoritative attendance time. Preserve client times only for diagnostics.
- Evaluate location using distance to the active session location plus fix age and reported horizontal accuracy. Treat Android's mock-location indicator and impossible travel/repeated-coordinate patterns as risk signals, not proof.
- Bind the selfie to the active session challenge; capture inside the app; check quality, face match, and PAD. Test with real campus lighting, camera types, and student demographics before enabling automatic decisions.
- Keep default capture windows short and explicit. Do not request background location, contacts, or unrelated permissions.
- Encrypt traffic and stored evidence; restrict access by role; keep secrets off the app; rate-limit attempts; log evidence views, exports, administrative access, and changes in append-only audit events; maintain backups and an incident process. Corrections should supersede the prior result with a reason rather than erase history.
- Define published retention periods. Delete raw selfies promptly after the review/appeal window unless an institution-approved exception applies; keep only the minimum attendance record needed for institutional policy.
- Provide an alternative attendance path for disability, camera/device failure, poor GPS, or service outages. Never make a face score the only appeal route.

## Privacy and fairness

Location and face images need strong privacy safeguards. Before launch, the institution should document purpose, lawful basis/notice, data fields, access, retention, deletion, vendor sharing, complaint/appeal path, and incident response under applicable Indian data-protection requirements. The DPDP Act 2023 and DPDP Rules 2025 have phased commencement; the institution's privacy/legal team should confirm which provisions apply at the planned deployment date, including any rules for students under 18.

Use clear, non-technical student-facing text. Explain when location is collected, that it is used only for the attendance action, what the selfie check does, who can review it, and how to appeal. Do not claim that automated face checks are perfectly authentic or error-free.

## Delivery phases

1. **Requirements and policy:** agree on institution login, class schedules, location radius/grace period, face/PAD vendor, retention, alternative attendance, and appeal rules.
2. **Prototype:** student flow and faculty dashboard with test data; manually review selfie results; trial several campus locations and devices.
3. **Pilot:** one course/site, limited duration, explicit notices, support contact, review metrics (false rejects, flagged share, time to resolve, GPS failures), and daily faculty feedback.
4. **Hardening:** tune thresholds and radius, assess security and privacy, validate backups/deletion/audit logs, verify accessibility and low-connectivity behavior.
5. **Rollout:** staged release, staff training, support process, monitored app updates, periodic access and retention reviews.

## Success criteria for a pilot

- A student can complete a check-in in under a minute on supported phones with clear permission prompts and understandable results.
- Valid students are not marked absent solely because of weak GPS, poor lighting, temporary network loss, or a device incompatibility; these cases are reviewable.
- Replayed or duplicate attempts cannot create multiple records, and changing coordinates or scores in the APK cannot bypass server checks.
- Faculty can create a session and resolve a flagged attempt without technical support; all manual changes have a reason and audit trail.
- Institution-approved privacy notice, retention/deletion process, security review, and alternate attendance route are ready before a live pilot.
- Track false-rejection/appeal rate, supervised false-acceptance checks, GPS retry rate by site/device, selfie outcomes by lighting/device (and demographics only where lawful), duplicate/replay blocks, outage recovery, and median review time. Set go/no-go limits with the institution after a baseline pilot; don't choose accuracy cutoffs without evidence.
- Manually check screen-reader labels, text scaling, color-independent status, and student flows on actual low-end phones and poor-network conditions.

## Pilot reliability scenarios

- Lose the network after capture, close/reopen the app, then reconnect: the item remains *Pending* until the server responds and exactly one attendance record is created.
- Tap submit or retry repeatedly: the same result returns and only one student/session record exists.
- Let a session or one-time challenge expire while offline: the app does not mark the student present; it explains retry/review options.
- Test stale/inaccurate/boundary GPS, mock location, low light, selfie mismatch, camera permission denial, verification-provider outage, and backend outage: each produces an understandable retry/review path, never a silent absence or client-side approval.
- Restore from backup and process a faculty correction: the audit history remains intact and corrections identify who changed the result and why.

## Faculty screen flow

Set up each campus place once by dropping a map pin, checking the displayed address, and testing the radius. For each class, faculty select course, time, and place, then tap **Start attendance**. During class, show a large session timer and simple totals. A review list should say *GPS reading uncertain* or *Selfie could not be matched*, not display technical error codes. Faculty can confirm, request a retry, or correct attendance with a reason. Do not rely on color alone to communicate status.

## Research basis

- Android recommends requesting location in context and provides foreground location APIs; geofences can be delayed and are not a precise classroom proof: [Location permissions](https://developer.android.com/develop/sensors-and-location/location/permissions), [retrieve current location](https://developer.android.com/develop/sensors-and-location/location/retrieve-current), [geofencing](https://developer.android.com/develop/sensors-and-location/location/geofencing).
- Play Integrity supports server-verified app/device signals and recommends tiered responses and nonce/request-hash validation: [Play Integrity overview](https://developer.android.com/google/play/integrity/overview).
- NIST guidance calls for presentation attack detection in remote biometric comparison and warns to assess performance; it is a benchmark reference, not a claim of conformance for this attendance app: [NIST SP 800-63A](https://pages.nist.gov/800-63-4/sp800-63a/ial-general/), [NIST passive PAD evaluation](https://www.nist.gov/publications/face-analysis-technology-evaluation-fate-part-10-performance-passive-software-based).
- OWASP MASVS provides a security baseline for authentication, storage, network, privacy, and resilience: [OWASP MASVS](https://mas.owasp.org/MASVS/).
- Android supports offline-first persistence and accessibility checks for mobile apps: [Offline-first architecture](https://developer.android.com/topic/architecture/data-layer/offline-first), [persistent background work](https://developer.android.com/develop/background-work/background-tasks/persistent/how-to/manage-work), [accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps).
- Android's release guidance covers app signing and staged rollout; Managed Google Play supports private apps for organizations: [App signing](https://developer.android.com/studio/publish/app-signing.html), [staged rollouts](https://support.google.com/googleplay/android-developer/answer/6346149), [private apps](https://support.google.com/googleplay/work/answer/9563481?hl=en).
- NIST documents demographic and image-quality variation in face matching. Ask vendors for independent error-rate and attack-test results for the exact version/configuration, and review image retention, deletion, secondary use, and subprocessors: [NIST demographic effects](https://pages.nist.gov/frvt/html/frvt_demographics.html), [NIST PAD evaluation](https://www.nist.gov/publications/face-analysis-technology-evaluation-fate-part-10-performance-passive-software-based).
- India's official releases describe the DPDP Act 2023 and DPDP Rules 2025; applicability and commencement should be confirmed for the institution and launch date: [MeitY / PIB release](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014&lang=2&reg=48), [India Code Act](https://www.indiacode.nic.in/indiacode/handle/123456789/22037?view_type=browse).

## Decisions still needed

- Which institution/account system will students and faculty use?
- Must every submission pass face matching automatically, or can faculty review all selfies?
- What location radius, grace period, and late policy fit each campus/classroom?
- What is the institution-approved retention period for selfies and attendance records?
- Is the first release Android-only, and will APK distribution be through Google Play or institution-managed installation?
