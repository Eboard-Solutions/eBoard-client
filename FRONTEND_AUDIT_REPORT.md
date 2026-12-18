# E-Board MIS — Frontend Audit Report

**Date:** 2026-12-18  
**Scope:** Full frontend UI/UX audit, bug fixing, and polish  
**Stack:** React 19, Vite 7, Tailwind CSS v4 (oklch), shadcn/ui, React Query, Axios, wouter, Recharts, Framer Motion, Socket.IO, react-big-calendar

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Fixes Applied](#fixes-applied)
   - [CSS Foundation](#css-foundation)
   - [Layout & Navigation](#layout--navigation)
   - [Auth & Security](#auth--security)
   - [Critical Bug Fixes](#critical-bug-fixes)
   - [Data Layer](#data-layer)
   - [Super Admin Pages](#super-admin-pages)
3. [Issues Identified — Not Fixed](#issues-identified--not-fixed)
   - [Dead Code](#dead-code)
   - [Type System](#type-system)
   - [Non-Functional Features](#non-functional-features)
   - [Security Concerns](#security-concerns)
   - [UI/UX Improvements](#uiux-improvements)
   - [ESLint & Build](#eslint--build)
4. [Files Modified](#files-modified)
5. [Files Deleted](#files-deleted)
6. [Verification](#verification)

---

## Executive Summary

The audit covered every page, component, hook, service, layout, and stylesheet in the E-Board MIS frontend. **30+ bugs were fixed** across CSS, layout, auth, data handling, and page-level logic. The most critical fix was in `ResponseObject.fromObject()`, where `||` instead of `??` caused empty API arrays and zero-valued pagination fields to silently become `null` — affecting every API call in the application. Additional fixes addressed token expiry validation, sidebar state desync, broken Tailwind classes, dead code cleanup, and numerous page-level correctness issues.

The production build and TypeScript check both pass cleanly after all changes.

---

## Fixes Applied

### CSS Foundation

| Fix | File(s) | Impact |
|-----|---------|--------|
| Merged useful variables from dead `App.css` into `index.css` | `src/index.css` | Added `--destructive-foreground`, `--warning`, `--warning-foreground`, `--success`, `--success-foreground` for both light and dark modes, plus `--radius-2xl` |
| Added `@theme inline` mappings for new variables | `src/index.css` | Tailwind utility classes like `bg-warning`, `text-success`, `text-destructive-foreground` now resolve correctly |
| Added glass utilities (`.glass`, `.glass-strong`) | `src/index.css` | Glassmorphism classes referenced in components now have definitions |
| Added custom scrollbar styles | `src/index.css` | Consistent 8px scrollbar with theme-aware colors |
| Deleted dead `App.css` | `src/App.css` | Eliminated conflicting `:root` and `.dark` variable definitions that could override `index.css` if accidentally imported |
| Deleted dead `lib/axios.ts` | `src/lib/axios.ts` | Removed a 7-line file with hardcoded `http://localhost:3000/api/v1` and no auth interceptors — a security risk if ever imported |

### Layout & Navigation

| Fix | File(s) | Detail |
|-----|---------|--------|
| Unified sidebar localStorage key | `src/components/layout/Sidebar.tsx` | Changed `eboard-sidebar-collapsed` → `sidebar-collapsed` to match `SidebarContext.tsx`. Previously the sidebar wrote one key and the layout read another, causing collapse state to desync. |
| Fixed Topbar/sidebar width mismatch | `src/components/layout/Topbar.tsx` | Topbar used `left-[248px]` (248px) but `SidebarOffset` used `ml-64` (256px). The 8px gap was visible as a misalignment. Changed to `left-64`. |
| Eliminated 1-second polling in SuperAdminLayout | `src/components/layout/SuperAdminLayout.tsx`, `src/components/layout/SuperAdminSidebar.tsx` | The layout polled `localStorage` every second to track sidebar state. Added `window.dispatchEvent(new Event('eboard:sa-sidebar-toggle'))` in the sidebar and removed the interval. |
| Added Settings link to SuperAdmin user menu | `src/components/layout/SuperAdminSidebar.tsx` | The user dropdown had only a Sign Out option. Added a Settings link to `/super-admin/settings`. |

### Auth & Security

| Fix | File(s) | Detail |
|-----|---------|--------|
| Fixed side-effect in render path | `src/hooks/api/useAuth.ts` | `useCurrentUser()` called `TokenService.setUser()` directly in the hook body, running on every render. Moved into `useEffect`. |
| Added `enabled` guard to `useCurrentUser` | `src/hooks/api/useAuth.ts` | The query now checks `!!TokenService.getAccessToken()` before firing, preventing a 401 on `/auth/me` for unauthenticated users. |
| Used canonical query key constant | `src/hooks/api/useAuth.ts` | Replaced inline `['auth', 'me']` with `AUTH_QUERY_KEYS.me` for cache key consistency. |
| Added JWT expiry validation | `src/components/layout/ProtectedRoute.tsx` | Previously only checked token existence. Now decodes the JWT with `jwt-decode` and validates the `exp` claim. Expired tokens are cleared and the user is redirected to sign in. |
| Fixed missing `useEffect` dependencies | `src/components/layout/ProtectedRoute.tsx` | Dependency array was `[]`; now includes `requiredRoles` and `setLocation`. |
| Fixed auth page default imports | `src/pages/auth/ForgotPassword.tsx`, `src/pages/auth/UserLogin.tsx` | Both used `import auth from '@/lib/auth'` (default import) but `lib/auth.ts` only has named exports. Changed to `import { authService } from '@/lib/auth'`. |
| Fixed confirm password field styling | `src/pages/auth/ResetPasswordForm.tsx`, `src/pages/auth/ActivateAccount.tsx` | Added `pl-11` padding and Lock icon wrapper on confirm password input to match the first password field. |

### Critical Bug Fixes

| Fix | File(s) | Severity | Detail |
|-----|---------|----------|--------|
| `ResponseObject.fromObject()` using `\|\|` instead of `??` | `src/api/response-object.ts` | **Critical** | Empty arrays `[]`, zero `totalRecords`, zero `totalPages`, and zero `currentPage` were treated as falsy and replaced with `null`. This affected every API call that went through the axios response interceptor. Changed all `\|\|` to `??`. |
| Invalid Tailwind classes `h-4.5` / `w-4.5` | `page-helpers.tsx`, `NotificationsPage.tsx`, `Documents.tsx`, `OrganisationsManagement.tsx` | High | `h-4.5` and `w-4.5` are not valid Tailwind classes (Tailwind uses integer spacing scale). Changed to `h-[18px]` / `w-[18px]` (4.5 × 4px = 18px). |
| Dynamic Tailwind class generation in PollsPage | `src/features/board-member/pages/PollsPage.tsx` | High | Used `.replace('bg-', 'text-')` to generate class names dynamically. Tailwind's JIT compiler cannot detect these at build time, so they were purged. Replaced with static lookup maps (`iconBgMap`, `iconTextMap`). |
| CSS color function mismatch in `_DataTableCard` | `src/pages/super-admin/_DataTableCard.tsx` | High | Used `hsl(var(--muted) / 0.55)` but CSS variables are defined in oklch format (`--muted: oklch(96.8% 0.006 250)`). `hsl()` cannot parse oklch values. Changed all instances to `color-mix(in oklch, var(--muted) 55%, transparent)`. |
| Meeting format icon mismatch | `src/pages/super-admin/MeetingsOverview.tsx` | Medium | `formatIcons` mapped `'in-person'` but the API type `MeetingFormat` uses `'physical'`. Physical meetings had no icon. |
| Role casing mismatch in CreateSuperAdmin | `src/pages/super-admin/CreateSuperAdminPage.tsx` | Medium | Sent `'SuperAdmin'` but `UserRole` type defines `'superAdmin'` (camelCase). Could cause the backend to reject the request. |
| Hardcoded placeholder names | `src/pages/super-admin/CreateSuperAdminPage.tsx` | Low | Input placeholders showed specific names ("Bernard", "Shihkule"). Changed to generic "First name" / "Last name". |
| `AgendaItemForm` ignoring `item` prop | `src/components/agenda/AgendaItemForm.tsx` | High | The `item` prop (for editing an existing agenda item) was completely ignored. `useState` always initialized with blank values, so edit mode showed an empty form. Now seeds from `item`. |
| "View all meetings" condition | `src/components/dashboard/UpcomingMeetingsWidget.tsx` | Medium | The link only appeared with exactly 5 meetings (`=== 5`). Changed to `>= 5`. |
| Hardcoded "Fiscal Year 2024" | `src/components/dashboard/BudgetSummaryWidget.tsx`, `src/pages/Finance.tsx` | Low | Changed to `new Date().getFullYear()` for automatic year. |
| HTML tags rendered as text in InviteDialog | `src/components/members/InviteDialog.tsx` | Medium | Template literal contained `<strong>${orgCode}</strong>` which rendered as literal text. Changed to JSX (`<strong>{orgCode}</strong>`). |

### Data Layer

| Fix | File(s) | Detail |
|-----|---------|--------|
| Added polling to `useNotifications` | `src/hooks/api/useNotifications.ts` | Was the only list hook with no real-time configuration, despite notifications being the most time-sensitive data. Added `staleTime: 30s`, `refetchInterval: 60s`, `refetchIntervalInBackground: false`, `refetchOnWindowFocus: true`. |

### Super Admin Pages

| Fix | File(s) | Detail |
|-----|---------|--------|
| Fixed broken JSX comment nesting | `src/pages/super-admin/SuperAdminDashboard.tsx` | Nested `{/* ... {/* ... */} ... */}` syntax caused a rendering error. |
| Added error state handling | `src/pages/super-admin/SuperAdminDashboard.tsx` | No error handling existed. If data hooks failed, the page would crash. Added a warning banner when any data fetch errors. |
| Replaced `as any` casts (×5) | `src/pages/super-admin/SettingsManagement.tsx` | Replaced with `Partial<PlatformSettings['organizationSettings']>` etc., using the already-imported `PlatformSettings` type. |
| Replaced `as any` cast | `src/pages/super-admin/UsersManagement.tsx` | Changed `[] as any` to `[] as User[]`. |
| Fixed shadow color hardcoded to violet | `src/pages/super-admin/_SuperAdminPageHeader.tsx` | Shadow was `shadow-violet-500/20` regardless of gradient. Changed to `shadow-black/10` for universal compatibility. |

---

## Issues Identified — Not Fixed

### Dead Code

These files are never imported and can be safely deleted:

| File | Description |
|------|-------------|
| `src/context/AuthContext.tsx` | `AuthProvider` and `useAuth` context hook defined but never mounted in the app tree. The app uses `useCurrentUser()` from `hooks/api/useAuth.ts` instead. |
| `src/lib/store.ts` | Re-exports types only; no consumer imports it. |
| `src/types/store.ts` | Zustand store types — Zustand has been fully replaced by React Query. |
| `src/types/enums.ts` | 403 lines of TypeScript enums that duplicate the string union types already defined in `api.types.ts`. |
| `src/lib/utils.tsx` | Contains a duplicate `cn()` function (simple string join, missing `tailwind-merge`), `apiFetch` with a hard redirect to `/login` on 401, and several hooks. The canonical `cn()` in `src/lib/utils.ts` (using `clsx` + `tailwind-merge`) is what all components use. |

### Type System

| Issue | Location | Impact |
|-------|----------|--------|
| Conflicting re-exports | `src/types/index.ts` | Does `export * from './api.types'` then re-exports legacy type aliases with the same names (`User`, `Task`, `Document`, `Poll`). Consumers may get the wrong type depending on import resolution. |
| Missing barrel exports | `src/hooks/api/index.ts` | `useMyOrganisation` and `useCreateSuperAdmin` are defined in their hook files but not exported from the barrel. Three pages import directly as a workaround. |
| Inconsistent query key naming | Various `hooks/api/*.ts` | 6 files use SCREAMING_SNAKE_CASE (`MEETINGS_QUERY_KEYS`), 10 use camelCase (`pollKeys`). |
| Inconsistent service import style | Various hooks | Some hooks import from the barrel (`@/api/services`), others from individual service files (`@/api/services/meetings.service`). |
| `useQueryClient()` naming | Various hooks | 11 files use `queryClient`, 3 use abbreviated `qc`. |

### Non-Functional Features

These features have UI but no working backend integration:

| Feature | Location | Status |
|---------|----------|--------|
| Topbar search | `Topbar.tsx` | Search input exists but is a non-functional stub |
| Finance: submit/approve/reject | `Finance.tsx` | Buttons have no `onClick` handlers |
| Finance: export report | `Finance.tsx` | Button has no handler |
| Document favorites | `Documents.tsx` | Dropdown item has no `onClick` |
| Document share | `Documents.tsx`, `DocumentViewer.tsx` | Dropdown item has no `onClick` |
| Announcements edit/delete | `Announcements.tsx` | Stubs showing `toast.info('connect hook')` |
| Members invite | `Members.tsx` / `InviteDialog.tsx` | Logs to console and shows toast, never calls API |
| AI Assistant | `AIAssistant.tsx` | Completely fake — uses `setTimeout` with hardcoded responses |
| Resolutions | `ResolutionsPage.tsx` | 158-line implementation commented out; shows "Coming Soon" |
| 2FA/TOTP setup | `Settings.tsx` | Hardcoded TOTP secret; `setTimeout` simulates verification |
| Settings: export all data | `Settings.tsx` | Button has no handler |
| Settings: manage API keys | `Settings.tsx` | Button has no handler |
| Reports: export | `Reports.tsx` | Export buttons have no handlers |
| DocumentViewer: print/favourite | `DocumentViewer.tsx` | Dropdown items have no handlers |

### Security Concerns

> These are documented in detail in `BACKEND_ISSUES_REPORT.md`.

| Concern | Location | Detail |
|---------|----------|--------|
| Azure SAS token leakage | `DocumentViewer.tsx` | Office documents are opened via Google Docs Viewer by passing the signed Azure URL. This sends the credentialed URL to a third-party service. |
| TOTP secret in QR API | `Settings.tsx` | Hardcoded secret `'JBSWY3DPEHPK3PXP'` is sent to `api.qrserver.com` in the URL for QR code generation. |
| Server session not invalidated | `src/lib/auth.ts` | `logout()` clears localStorage but never calls the backend `/auth/logout` endpoint. Server-side tokens remain valid. |

### UI/UX Improvements

| Area | Detail |
|------|--------|
| Monolithic files | `Dashboard.tsx` (1731 lines), `PollsPage.tsx` (1007 lines), `Meetings.tsx` (1091 lines), `Documents.tsx` (1684 lines). These should be decomposed into smaller component files. |
| PollsPage fake features | Client-side-only comments and reactions that are never persisted to the backend. Participation rate is fabricated. |
| CSS injection pattern | `Dashboard.tsx`, `Landing.tsx`, `Organisation.tsx` append `<style>` elements to `<head>` via `document.createElement`. None clean up on unmount (though they check for existing IDs to avoid duplicates). |
| Bundle size | Production bundle is 2031 kB (gzipped: 552 kB). Code splitting via `React.lazy()` and dynamic `import()` for route-level chunks would significantly reduce initial load. |
| `'use client'` directives | Several files include `'use client'` which has no effect in a Vite SPA. |
| Theme toggle desync | Three independent theme toggle implementations (Sidebar, Topbar, SuperAdminSidebar) that read and write `localStorage` independently and could desync. |
| `unwrapArray` duplication | Every page has its own response-unwrapping helper with slightly different logic. Should be a single shared utility. |

### ESLint & Build

| Metric | Value |
|--------|-------|
| ESLint problems (pre-audit) | 230 (211 errors, 19 warnings) |
| Primary error categories | `@typescript-eslint/no-explicit-any`, `react-hooks/exhaustive-deps` |
| TypeScript check | Passes cleanly (`tsc --noEmit`) |
| Production build | Passes (`npm run build`) |
| Build warning: bundle size | 2031 kB — exceeds 500 kB chunk size recommendation |
| Build warning: missing file | `/src/main.css` referenced in a comment but doesn't exist |

---

## Files Modified

| File | Changes |
|------|---------|
| `src/index.css` | Added warning/success/destructive-foreground CSS variables, theme mappings, glass utilities, scrollbar styles |
| `src/api/response-object.ts` | Changed `\|\|` to `??` in `fromObject()` |
| `src/hooks/api/useAuth.ts` | Fixed side-effect-in-render, added `enabled` guard, used canonical query key |
| `src/hooks/api/useNotifications.ts` | Added polling configuration |
| `src/components/layout/Sidebar.tsx` | Unified localStorage key |
| `src/components/layout/Topbar.tsx` | Fixed sidebar width offset |
| `src/components/layout/SuperAdminLayout.tsx` | Removed 1-second polling interval |
| `src/components/layout/SuperAdminSidebar.tsx` | Added event dispatch on toggle, added Settings link |
| `src/components/layout/ProtectedRoute.tsx` | Added JWT expiry check, fixed deps |
| `src/components/agenda/AgendaItemForm.tsx` | Fixed `item` prop being ignored |
| `src/components/dashboard/UpcomingMeetingsWidget.tsx` | Fixed `=== 5` to `>= 5` |
| `src/components/dashboard/BudgetSummaryWidget.tsx` | Dynamic fiscal year |
| `src/components/members/InviteDialog.tsx` | Fixed HTML in template literal |
| `src/features/board-member/components/page-helpers.tsx` | Fixed `h-4.5 w-4.5` |
| `src/features/board-member/pages/NotificationsPage.tsx` | Fixed `h-4.5 w-4.5` |
| `src/features/board-member/pages/PollsPage.tsx` | Fixed dynamic Tailwind classes |
| `src/pages/Documents.tsx` | Fixed `h-4.5` |
| `src/pages/Finance.tsx` | Dynamic fiscal year |
| `src/pages/auth/ForgotPassword.tsx` | Fixed default import |
| `src/pages/auth/UserLogin.tsx` | Fixed default import |
| `src/pages/auth/ResetPasswordForm.tsx` | Fixed confirm password padding |
| `src/pages/auth/ActivateAccount.tsx` | Fixed confirm password padding |
| `src/pages/super-admin/OrganisationsManagement.tsx` | Fixed `h-4.5 w-4.5` |
| `src/pages/super-admin/MeetingsOverview.tsx` | Fixed `'in-person'` → `'physical'` |
| `src/pages/super-admin/CreateSuperAdminPage.tsx` | Fixed role casing, placeholder names |
| `src/pages/super-admin/SuperAdminDashboard.tsx` | Fixed JSX comments, added error state |
| `src/pages/super-admin/SettingsManagement.tsx` | Replaced 5× `as any` |
| `src/pages/super-admin/UsersManagement.tsx` | Replaced `as any` |
| `src/pages/super-admin/_SuperAdminPageHeader.tsx` | Fixed shadow color |
| `src/pages/super-admin/_DataTableCard.tsx` | Fixed hsl→oklch color functions |

## Files Deleted

| File | Reason |
|------|--------|
| `src/App.css` | Dead code — never imported. Contained conflicting CSS variable definitions. Useful values merged into `index.css`. |
| `src/lib/axios.ts` | Dead code — never imported. Hardcoded localhost URL with no auth interceptors. |

---

## Verification

| Check | Result |
|-------|--------|
| `npx tsc --noEmit` | **Pass** — zero errors |
| `npm run build` | **Pass** — builds successfully |
| Existing functionality preserved | Yes — no features removed, no API integrations replaced, no mock data introduced |
| Backend unchanged | Yes — no backend or database modifications made |

---

*Report generated as part of the E-Board MIS frontend audit, 2026-12-18.*
