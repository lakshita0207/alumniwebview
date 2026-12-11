# AlumniNet

AlumniNet is a responsive React frontend for a college alumni networking platform. It brings student features such as alumni discovery, mentorship, job and internship referrals, guidance sessions, and notifications into one interface.

## Project status

The frontend pages, routes, sidebar, and page-to-page navigation are connected. Firebase Authentication handles email/password and Google sign-in. Registration provisions a `users/{uid}` document and a starter student or alumni profile. Student and alumni profiles, opt-in alumni directory visibility, mentorship requests, opportunities, guidance sessions/bookings, and personal notifications now use Firestore client services.

The `STUDENT`/`ALUMNI` role is stored in the user's Firestore record and mirrored to local storage for frontend navigation. Since users choose their role during registration and there is no trusted admin backend on the Spark plan, this is not proof of alumni status and must not authorize privileged operations. Admin workflows remain frontend-only.

Before using the data features, publish the current `firestore.rules` from the Firebase Console or with the Firebase CLI. The rules limit directory results to signed-in students and expose only a separate public profile projection; alumni must explicitly opt in from **My Profile → Edit Profile**. Verification badges cannot be enabled by alumni from the app. Student/alumni directory records, mentorship requests, opportunities, sessions/bookings, and notifications are scoped by Firestore rules to the authenticated users who need them.

Firestore data services are client-side prototype services, not a trusted server. Alumni-created opportunities are visible immediately, and each guidance session represents one bookable time slot. Booking and cancellation use Firestore transactions so two students cannot claim the same available slot at once. Cloud Functions, admin moderation, and production-grade alumni verification are not included.

After publishing the rules and signing in with initialized accounts:

- Login and registration use Firebase Authentication and initialize the matching Firestore profile.
- Student and alumni profile pages read and update their own Firestore profile documents.
- Directory, mentorship, opportunity, session/booking, notification, and profile actions use Firestore with role- and owner-scoped rules.
- Student and Alumni routes are role-gated in the frontend. That navigation guard is not an authorization boundary; Firestore rules enforce data access.
- The alumni dashboard and alumni data subpages use the same Firestore services. Without published rules or initialized accounts, these actions will show an error instead of loading or saving records.
- Admin routes are frontend-only and have no trusted admin data services.

## Features

- Responsive landing page, Firebase email/password login and registration, and Google sign-in
- Student dashboard with shared sidebar and header
- Alumni directory with filters and alumni profile navigation
- Alumni profile with a mentorship request dialog
- Mentorship requests grouped by status
- Job and internship opportunity search and details
- Guidance session search, details, booking confirmation, and upcoming bookings
- Notifications with read/unread presentation and action callbacks
- Student profile view with edit, save, and cancel controls
- Alumni dashboard with backend-ready statistics, mentorship-request, opportunity, session, and notification previews
- Alumni sidebar routes for profile, mentorship, opportunities, sessions, and notifications
- Role-gated admin dashboard with backend-ready statistics, alumni verification, job-post moderation, activity, and quick actions
- Empty, loading, and error states for data-driven sections
- Optional auth and page-service props for future integration

## Technology

- React 18
- Vite 6
- React Router 7
- Lucide React
- CSS

## Requirements

- Node.js 18 or newer
- npm

Check your installed versions:

```bash
node --version
npm --version
```

## Install and run

From the project root, install dependencies:

```bash
npm install
```

Start the local development server:

```bash
npm run dev
```

Open the URL printed by Vite in your browser. The default is usually:

```text
http://localhost:5173
```

## Production build

Create the production build:

```bash
npm run build
```

Vite writes the deployable static site to `dist/`. For Vercel, use the following project settings:

| Setting | Value |
| --- | --- |
| Framework preset | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Install command | `npm install` (or Vercel's automatic detection) |

`vercel.json` rewrites direct requests for app routes to the SPA entry point on Vercel. GitHub Pages deployment is configured in `.github/workflows/deploy.yml`; it publishes on pushes to `main`. GitHub Pages serves this repository under `/alumniwebview/`.

After enabling GitHub Pages for the repository, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. Once the workflow succeeds, the site is available at `https://lakshita0207.github.io/alumniwebview/`.

Preview that build locally:

```bash
npm run preview
```

## Firebase Authentication setup

Copy `.env.example` to `.env.local` and add the Firebase web app configuration values. The Firebase client config is included in the frontend build, so it is public; do not put passwords or service-account credentials in these variables.

In Firebase Console, enable **Authentication → Sign-in method → Email/Password** and **Google**. Add the development and deployed hostnames under **Authentication → Settings → Authorized domains**. For GitHub Pages, add the same variable names as repository variables under **Settings → Secrets and variables → Actions → Variables**; the Pages workflow passes them into the Vite build. For other hosts, configure them in the hosting provider's build environment.

The app uses Firebase Auth persistence for login sessions. Publish the rules in `firestore.rules` before using profile or feature reads and writes. The repository is configured for the Firebase CLI; authenticate and deploy with:

```bash
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules
```

Student/alumni roles are checked in Firestore rules, but roles are user-selected and do not verify alumni status or enable admin access. Admin access still requires a trusted role supplied by a future backend.

Feature collections include `alumni_directory` (minimal public profile projections, only for alumni who opt in), `mentorship_requests`, `opportunities`, `guidance_sessions`, `session_bookings`, and `notifications`. Private student/alumni profile documents are not used as public directory documents. Changing directory visibility from an alumni profile publishes or removes that user's projection.

## Firestore sample records

`firestore-sample-data.json` contains fictional records for the app's Firestore collections, with no more than two records per collection. Its sample document IDs are not Firebase Authentication UIDs. `src/firestoreSeed.js` exports an explicit one-time seed function; it requires a signed-in Firebase user, checks that the target document IDs are unused, and writes the batch only if the current Firestore security rules permit it. It does not delete or overwrite existing documents. The seed function is not run automatically by the app.

Firestore security rules are managed separately in Firebase Console. Do not make the database publicly readable or writable to enable seeding. A client-side role selection is not sufficient to authorize admin writes.

## Routes

| URL | Page |
| --- | --- |
| `/` | Landing page |
| `/login` | Login |
| `/register` | Registration |
| `/student/dashboard` | Student dashboard (requires `STUDENT` role) |
| `/student/find-alumni` | Alumni directory |
| `/student/alumni/:id` | Alumni profile; `:id` is the alumni ID |
| `/student/mentorship` | Mentorship requests |
| `/student/opportunities` | Job and internship referrals |
| `/student/opportunities/:id` | Opportunity details; `:id` is the opportunity ID |
| `/student/sessions` | Available sessions and upcoming bookings |
| `/student/sessions/:id` | Session details; `:id` is the session ID |
| `/student/notifications` | Notifications |
| `/student/profile` | Student profile |
| `/alumni/dashboard` | Alumni dashboard (requires `ALUMNI` role) |
| `/alumni/profile` | Alumni profile and edit form |
| `/alumni/mentorship` | Alumni mentorship requests workspace |
| `/alumni/opportunities` | Alumni job and internship posts workspace |
| `/alumni/sessions` | Alumni guidance sessions workspace |
| `/alumni/notifications` | Alumni notifications workspace |
| `/admin/dashboard` | Admin dashboard (requires an authenticated `ADMIN` role) |
| `/admin/alumni-verification` | Alumni verification workspace (admin role required) |
| `/admin/users` | User management workspace (admin role required) |
| `/admin/opportunities` | Opportunity moderation workspace (admin role required) |
| `/admin/analytics` | Analytics workspace (admin role required) |
| `/admin/notifications` | Admin notifications workspace (admin role required) |

Student and alumni dashboard links use React Router navigation. Unknown routes display the not-found page.

## Optional service integration

This project has no custom server backend. Firebase Authentication handles login, registration, Google sign-in, session persistence, and logout. `src/firestoreProfiles.js` handles profile reads/writes; `src/firestoreFeatures.js` supplies the directory, mentorship, opportunities, sessions/bookings, notifications, and dashboard data services. These use the Firebase client SDK and Firestore Security Rules.

`App` accepts optional `auth` and `services` props. Feature callbacks report Firestore errors to the page rather than treating failed operations as successful. Role-gated routes are frontend navigation controls and do not provide server-side authorization.

## Project structure

```text
src/
├── App.jsx                  # Landing page and route definitions
├── main.jsx                 # React entry point and BrowserRouter
├── AuthContext.jsx          # Shared auth callback context
├── AuthPages.jsx            # Login and registration forms
├── firebase.js              # Firebase app and Firestore initialization
├── firebaseAuth.js          # Firebase authentication and profile provisioning
├── firestoreProfiles.js     # Student/alumni profile services
├── firestoreFeatures.js     # Firestore feature and dashboard services
├── firestoreSeed.js         # Explicit, optional sample-data seeding
├── StudentDashboard.jsx    # Student dashboard, sidebar, and header
├── FindAlumniPage.jsx       # Alumni directory and reusable alumni card
├── AlumniProfilePage.jsx    # Alumni profile and mentorship dialog
├── MentorshipPage.jsx       # Mentorship request list and status tabs
├── OpportunitiesPage.jsx   # Opportunity list, card, and detail page
├── SessionsPage.jsx         # Session list, details, and booking dialog
├── NotificationsPage.jsx   # Notifications list and actions
├── StudentProfilePage.jsx  # Student profile and edit form
├── AlumniDashboard.jsx     # Alumni dashboard and shared alumni navigation/header
├── AlumniOwnProfilePage.jsx # Alumni profile display and edit form
├── AdminDashboard.jsx      # Admin dashboard, header, sidebar, and shared data states
├── AdminManagementPages.jsx # Admin verification, users, moderation, analytics, and notifications
├── styles.css               # Global and landing page styles
├── dashboard.css            # Shared student dashboard styles
├── auth.css                 # Authentication page styles
├── find-alumni.css          # Alumni directory styles
├── alumni-profile.css       # Alumni profile styles
├── alumni-own-profile.css   # Alumni's own profile and edit form styles
├── mentorship.css           # Mentorship styles
├── opportunities.css        # Opportunity styles
├── sessions.css             # Guidance session styles
├── notifications.css        # Notification styles
├── student-profile.css      # Student profile styles
├── alumni-dashboard.css     # Alumni dashboard and workspace styles
├── admin-dashboard.css      # Admin dashboard and shared admin workspace styles
└── admin-management.css     # Admin management page and chart styles
```

## npm scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |

## License

No license has been specified for this project. Add a license file if you want to define how others may use, modify, or distribute it.
