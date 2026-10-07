# AlumniNet

AlumniNet is a responsive React frontend for a college alumni networking platform. It brings student features such as alumni discovery, mentorship, job and internship referrals, guidance sessions, and notifications into one interface.

## Project status

The frontend pages, routes, sidebar, and page-to-page navigation are connected and work together. This repository does **not** include a Spring Boot backend, database, or real authentication service. Data-driven pages start with empty data; they do not contain sample alumni, jobs, sessions, bookings, mentorship requests, or notifications.

The pages expose optional props and callbacks for future backend integration. The frontend is connected. Until backend services are added:

- Real API data is not fetched or saved.
- Login and registration display a message that authentication is not connected.
- Booking, mentorship, notification, and profile actions do not pretend that a backend operation succeeded.
- Student, Alumni, and Admin routes are role-gated in the frontend. Until an authentication service supplies the current role, protected routes redirect to `/login`. Backend APIs must independently enforce authorization.
- The alumni dashboard has its own responsive workspace, but its data and alumni subpages need backend/service integration.
- All Admin routes are role-gated and prepared for dashboard, verification, user management, opportunity moderation, analytics, and notification services.

## Features

- Responsive landing page, login form, and registration form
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

`vercel.json` rewrites direct requests for React Router paths to the SPA entry point, so refreshing a nested route such as `/student/dashboard` serves the app instead of returning a hosting 404.

Preview that build locally:

```bash
npm run preview
```

## Environment variables

The frontend currently has no API client or configured backend endpoints, so no environment variables are required to build or deploy it. Do not put passwords, tokens, private API keys, or other secrets in frontend code; values embedded in a Vite build are public.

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

## Backend and authentication integration

`App` accepts optional `auth` and `services` props. The route components receive the matching service object as props. The current `src/main.jsx` renders `<App />` without these props, so the connected frontend runs with empty states until backend services are supplied.

When the backend is ready, provide real service functions from the application entry point or another app-level integration layer. The callbacks should call the backend, return its real result, and reject or return an error when a request fails. Do not return success unless the backend confirms success.

### Authentication callbacks

| Callback | Expected behavior |
| --- | --- |
| `auth.login({ email, password, remember })` | Authenticate the user. Return the authenticated user or role (`student`, `alumni`, or `admin`) so the UI can navigate to the correct dashboard. |
| `auth.register(formData)` | Submit registration. On confirmed success, the UI navigates to `/login`. |
| `auth.logout()` | Clear the real authentication/session state. The UI then navigates to `/login`. |

The frontend stores the role returned by a successful login callback in the in-memory auth context and clears it after a successful logout. It does not store or refresh JWTs. Supply the authenticated role/user through the `auth` prop on app startup, and have the authentication service manage secure token/session handling. Client-side route guards are for navigation only; APIs must independently authorize each request.

### Page service props

Pass these optional objects under the matching key in `services`:

| `services` key | Data and callback props |
| --- | --- |
| `dashboard` | `data`, `loading`, `error`, `onLoad()` |
| `alumniDirectory` | `alumni`, `loading`, `error`, `onLoad()`, `onSearch(filters)`, `onRequestMentorship`, `onViewProfile` |
| `alumniProfile` | `alumni`, `loading`, `error`, `onLoad(id)`, `onRequestMentorship({ alumniId, message })` |
| `mentorship` | `requests`, `loading`, `error`, `onLoad()`, `onCancelRequest(id)`, `onBookSession(request)` |
| `opportunities` | `opportunities`, `loading`, `error`, `onLoad()`, `onSearch(filters)`, `onApply(opportunity)` |
| `opportunityDetail` | `opportunity`, `loading`, `error`, `onLoad(id)`, `onApply(opportunity)` |
| `sessions` | `sessions`, `bookings`, loading/error props, `onSearch(filters)`, `onLoadBookings()`, `onConfirmBooking(sessionId)`, `onCancelBooking(bookingId)` |
| `sessionDetail` | `session`, `loading`, `error`, `onLoad(id)`, `onConfirmBooking(sessionId)` |
| `notifications` | `notifications`, `unreadCount`, `loading`, `error`, `onLoad()`, `onMarkAsRead(id)`, `onMarkAllAsRead()`, `onDelete(id)`, `onOpenRelated(notification)` |
| `studentProfile` | `profile`, `notifications`, `unreadCount`, `loading`, `error`, `onLoad()`, `onSaveProfile(profile)` |
| `alumniDashboard` | `data`, `loading`, `error`, `onLoad()`, `onRespondToMentorship(id, status)`, `onViewStudentProfile(studentId)` |
| `alumniProfileWorkspace` | `profile`, `notifications`, `unreadNotificationCount`, `loading`, `error`, `profileNotFound`, `onLoad()`, `onSaveProfile(profile)`, `onUploadPhoto(file)` |
| `alumniMentorship` | `data` (requests), `alumni`, `notifications`, `unreadNotificationCount`, `loading`, `error`, `onLoad()`, `onRespondToMentorship(id, status)` |
| `alumniOpportunities` | `data` (posts), shared workspace props, `onLoad()`, `onCreateOpportunity(opportunity)` |
| `alumniSessions` | `data` (sessions), shared workspace props, `onLoad()`, `onCreateSession(session)` |
| `alumniNotifications` | `data` (notifications), shared workspace props, `onLoad()`, `onMarkAsRead(id)`, `onMarkAllAsRead()`, `onDeleteNotification(id)`, `onOpenRelated(notification)` |
| `adminDashboard` | `data.stats`, `data.admin`, `data.notifications`, `data.verificationRequests`, `data.opportunityRequests`, `data.recentActivity`; `loading`, `error`, section loading/error props, `onLoad()`, `onLoadVerifications()`, `onLoadOpportunities()`, `onLoadActivity()`, `onVerifyAlumni(id, action)`, `onModerateOpportunity(id, action)`, `onViewVerification(request)`, `onViewOpportunity(request)` |
| `adminVerification` | `requests` (or `verifications`/`data`), `admin`, `notifications`, `unreadNotificationCount`, `loading`, `error`, `onLoad()`, `onSearch(filters)`, `onLoadDetail(id)`, `onApprove(id)`, `onReject(id)`, `onViewDetails(request)` |
| `adminUsers` | `users` (or `data`), shared header/loading/error props, `onLoad()`, `onSearch(filters)`, `onLoadDetail(id)`, `onActivate(id)`, `onDeactivate(id)` |
| `adminOpportunities` | `opportunities` (or `posts`/`data`), shared header/loading/error props, `onLoad()`, `onSearch(filters)`, `onLoadDetail(id)`, `onApprove(id)`, `onReject(id)` |
| `adminAnalytics` | `summary` (or `data`), chart arrays (`usersChart`, `mentorshipChart`, `opportunityChart`, `mentorshipStatusChart`, `verificationStatusChart`, `activityChart`), shared header/loading/error props, `onLoad(filters)`, `onFilter(filters)` |
| `adminNotifications` | `notifications`, `unreadCount`, `admin`, `loading`, `error`, `onLoad()`, `onMarkAsRead(id)`, `onMarkAllAsRead()`, `onDelete(id)`, `onOpenRelated(notification)` |

Search callbacks receive the current filters as an object so a service can convert them to query parameters. Profile and detail pages receive IDs from the route. The alumni profile save callback receives the editable profile, skills, mentorship, links, and experience fields; its service can persist these using the profile, skills, and experience endpoints. The UI uses backend-provided IDs, status, links, and profile data; it does not manufacture records or application URLs.

Admin service callbacks should connect to the corresponding `/api/admin/...` endpoints for dashboard data, verification details/decisions, users and account status, opportunity details/decisions, analytics, and notification actions. Search callbacks receive the current filters; analytics callbacks receive `{ dateRange, month, year }`. Notification clicks route to the relevant moderation page and include an available related entity ID in the URL query and navigation state. The dashboard's optional section loaders can fetch verification, opportunity, and recent activity feeds independently. The interface confirms status-changing actions, prevents concurrent actions, and only reports success after its callback resolves successfully. Protect admin APIs on the server as well as using the client-side role gate.

An integration layer can pass those implementations to the app, for example:

```jsx
<App auth={authService} services={pageServices} />
```

`authService` and `pageServices` are application-provided objects; they are **not** included in this repository. Supply the authenticated user or role in `auth.user`, `auth.currentUser`, or `auth.role` for admin routes. The role check is a frontend navigation guard only; the backend must independently authorize every admin API. The app entry point must be updated to provide auth and service implementations when integrating the backend.

## Project structure

```text
src/
├── App.jsx                  # Landing page and route definitions
├── main.jsx                 # React entry point and BrowserRouter
├── AuthContext.jsx          # Shared auth callback context
├── AuthPages.jsx            # Login and registration forms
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
