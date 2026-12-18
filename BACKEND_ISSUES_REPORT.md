# Backend Issues Report

> Generated during the full frontend UI/UX audit on 2026-12-18.
> **No backend or database changes were made.** This report documents issues identified from the frontend that require backend team attention.

---

## Critical

### 1. Token Refresh Field Name Mismatch

**Location:** `src/api/client.ts` (response interceptor) vs `src/api/services/auth.service.ts`

The axios response interceptor expects the refresh-token endpoint to return `{ accessToken, refreshToken }`, but `auth.service.ts` destructures the response as `{ at, rt }`. If these field names do not match the actual backend response, the token refresh flow silently fails and users are logged out on the first 401.

**Suggested action:** Confirm and document the exact field names returned by `POST /auth/refresh-token`. Align the frontend interceptor and service to match.

---

### 2. Inconsistent Response Wrapping

**Location:** All API endpoints

The frontend `ResponseObject.fromObject()` was using `||` instead of `??`, which collapsed empty arrays (`[]`) and zero values (`0`) into `null`. We fixed this on the frontend, but the root cause is that some endpoints return the standard `{ statusCode, message, data }` wrapper while others return raw data. The frontend must handle both shapes with defensive unwrapping (`unwrapArray`, `extractList`, etc.) — every page has its own variant.

**Suggested action:** Standardise all API responses to consistently use `{ statusCode, message, data, totalRecords?, totalPages?, currentPage?, isLast? }`. Document the contract so the frontend can drop its per-page unwrap helpers.

---

### 3. Server-Side Session Not Invalidated on Logout

**Location:** `src/lib/auth.ts` `logout()`, `src/hooks/api/useAuth.ts` `useLogout()`

`lib/auth.ts` `logout()` only clears localStorage — it never calls the server `POST /auth/logout` endpoint. While `useLogout()` does call `authService.logout(userId)`, which routes through the service, parts of the app (e.g. the SuperAdmin sidebar sign-out button) call `authService.logout()` from `lib/auth.ts` directly, bypassing the server call. This means refresh tokens may remain valid on the server.

**Suggested action:** Ensure the backend invalidates the refresh token on `POST /auth/logout`. Audit all frontend logout paths to confirm they call the server endpoint before clearing local state. We did not modify the logout flow because it touches authentication.

---

## High Priority

### 4. Resolutions API Does Not Exist

**Location:** `src/api/services/resolutions.service.ts`, `src/features/board-member/pages/ResolutionsPage.tsx`

The frontend has a full `resolutions.service.ts` with CRUD operations, a `useResolutions` hook, and a `ResolutionsPage` — but the original page implementation is commented out and replaced with a "Coming Soon" placeholder. The service's `getAll()` catches errors and returns `ResponseObject(404, 'Not found', [])`, confirming no backend controller exists.

**Suggested action:** Implement the `/resolutions` REST controller (CRUD + vote casting) or remove the frontend service/hooks to avoid dead code.

---

### 5. Calendar Service Not Wired

**Location:** `src/api/services/calendar.service.ts`, `src/pages/CalendarPage.tsx`

`calendar.service.ts` exists but is not exported from the services barrel (`src/api/services/index.ts`), and no calendar endpoint is defined in `src/config/api.config.ts`. The CalendarPage synthesises calendar events from meetings and tasks data instead.

**Suggested action:** Either implement a dedicated calendar endpoint that returns unified events, or document that the frontend derives calendar data from existing resources and remove the orphaned service file.

---

### 6. Meeting Format Enum Value

**Location:** `src/types/api.types.ts` line 211

The canonical type is `MeetingFormat = 'online' | 'physical' | 'hybrid'`. Several super-admin pages were using `'in-person'` instead of `'physical'` — we fixed the frontend. The backend should document and enforce these enum values.

**Suggested action:** Add enum validation on the backend for `meetingFormat` and document the allowed values in the API docs.

---

### 7. Role String Casing Inconsistencies

**Location:** `src/types/api.types.ts` line 110

The `UserRole` type is `'superAdmin' | 'OrgAdmin' | 'BoardMember' | 'secretary'` — four different casing conventions in one union. Frontend pages compare roles with varying cases (`BoardMember`, `BOARD_MEMBER`, `boardmember`, `board`), leading to silent filter failures.

**Suggested action:** Standardise role strings to a single convention (e.g. all lowercase: `superadmin`, `orgadmin`, `boardmember`, `secretary`) and enforce them on write. Provide a migration for existing data.

---

### 8. Document Viewer Leaks Credentials to Third-Party Service

**Location:** `src/pages/DocumentViewer.tsx` line 462

The `OfficeViewer` component sends signed Azure SAS token URLs to `https://docs.google.com/viewer?url=...`. This leaks potentially credentialed Azure storage URLs to Google's servers.

**Suggested action:** Provide a backend-proxied document preview endpoint, or generate separate short-lived, read-only download URLs that do not contain sensitive SAS tokens.

---

## Medium Priority

### 9. No Pagination on List Endpoints

Several pages fetch all records at once with no pagination:
- **Users management** (`/users`) — no `page`/`limit` params
- **Members page** — fetches all org users
- **Documents page** — no server-side pagination
- **Notifications** — fetches full list

**Suggested action:** Add `page`, `limit`, `sort`, `order` query parameters to all list endpoints. Return `totalRecords`, `totalPages`, `currentPage`, `isLast` in the response wrapper.

---

### 10. Missing or Unused Endpoints

| Endpoint | Status |
|----------|--------|
| `GET /documents/:id/download-url` | Defined in `ENDPOINTS` config but frontend access patterns are inconsistent |
| `POST /auth/introspect` | Defined in config, no frontend hook uses it |
| `DELETE /auth/account` | Defined in config, no frontend hook uses it |
| `GET /compliance/:id` | No detail endpoint — only list exists |
| `POST /users/bulk-delete` | No bulk user operations exist (documents, tasks, polls all have them) |
| `PATCH /users/:id/toggle-status` | Frontend hook `useToggleUserStatus` comments suggest this needs a dedicated endpoint |

**Suggested action:** Audit the endpoint list. Remove endpoints that will never be used; implement those the frontend needs.

---

### 11. Settings Update Response Lacks Scoping

**Location:** `src/hooks/api/useSettings.ts`

`useUpdateSettings` invalidates all settings caches because the update response does not indicate which organisation's settings were changed. The hook cannot do targeted cache invalidation.

**Suggested action:** Return the `organisationId` (or the full settings object) in the update response so the frontend can precisely invalidate only the affected cache entry.

---

### 12. No Avatar Upload Endpoint

**Location:** `src/pages/Profile.tsx`

The profile page explicitly notes: *"File upload coming once the backend exposes a route."* Users can only set an avatar via URL, not by uploading a file.

**Suggested action:** Add `POST /auth/me/avatar` (multipart/form-data) that stores the image and returns the public URL.

---

### 13. 2FA/TOTP Setup Endpoints Missing

**Location:** `src/pages/Settings.tsx` lines 145-155

The settings page has a hardcoded TOTP secret (`'JBSWY3DPEHPK3PXP'`) and simulates verification with `setTimeout`. It also generates the QR code via a third-party service (`api.qrserver.com`), leaking the secret in the URL.

**Suggested action:** Implement:
- `POST /auth/2fa/setup` — generate and return a TOTP secret + provisioning URI
- `POST /auth/2fa/verify` — verify a TOTP code and enable 2FA
- `POST /auth/2fa/disable` — disable 2FA with confirmation
- Generate QR codes server-side or return only the provisioning URI for client-side generation

---

### 14. Member Invite / Activation Email Endpoint Missing

**Location:** `src/components/members/InviteDialog.tsx`

The invite dialog collects email addresses and roles but only logs to the console. No API call is made.

**Suggested action:** Implement `POST /organisations/:id/invite` that accepts `{ emails: string[], role: UserRole }` and sends activation emails.

---

## Low Priority

### 15. Finance Module Endpoints Missing

**Location:** `src/pages/Finance.tsx`

The finance page has non-functional buttons for:
- Submit expense for approval
- Approve expense
- Reject expense
- Export financial report

All budget/expense data is derived from the overview analytics endpoint. No dedicated finance CRUD endpoints exist.

**Suggested action:** If the finance module is planned, implement expense CRUD and approval workflow endpoints. If not planned, consider removing or disabling the finance UI.

---

### 16. Report Export Endpoints Missing

**Location:** `src/pages/Reports.tsx`

"Export" and "Export All Reports" buttons have no click handlers. No backend endpoint exists for generating downloadable reports (PDF, CSV, etc.).

**Suggested action:** Add report generation endpoints (e.g. `GET /reports/export?type=pdf&range=...`).

---

### 17. Global Search Endpoint Missing

**Location:** `src/components/layout/Topbar.tsx`

The search input in the top bar is a non-functional stub. It renders an input field but performs no search.

**Suggested action:** Implement `GET /search?q=...&scope=...` that searches across meetings, documents, tasks, members, and announcements.

---

## Summary

| Severity | Count | Fixed on Frontend | Needs Backend |
|----------|-------|-------------------|---------------|
| Critical | 3 | 1 (ResponseObject) | 3 |
| High | 5 | 1 (meeting format) | 5 |
| Medium | 6 | 0 | 6 |
| Low | 3 | 0 | 3 |
| **Total** | **17** | **2** | **17** |
