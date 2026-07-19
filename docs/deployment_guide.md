# 🏟️ Sports Hall Booking System
### Developer Deployment Guide — ServiceNow Service Portal
**Version:** 1.0.0 | **Author:** ServiceNow Architecture Team | **Scoped App:** `x_snc_sphall`

---

## 📋 Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Scoped Application Setup](#2-scoped-application-setup)
3. [Database Layer Deployment](#3-database-layer-deployment)
4. [Role & ACL Configuration](#4-role--acl-configuration)
5. [Script Includes](#5-script-includes)
6. [Business Rules](#6-business-rules)
7. [Client Scripts](#7-client-scripts)
8. [Scheduled Jobs](#8-scheduled-jobs)
9. [Service Portal Setup](#9-service-portal-setup)
10. [Widget Deployment](#10-widget-deployment)
11. [Email Notifications](#11-email-notifications)
12. [Reports & Dashboard](#12-reports--dashboard)
13. [System Properties](#13-system-properties)
14. [Testing & Verification](#14-testing--verification)
15. [Rollback Procedure](#15-rollback-procedure)

---

## 1. Prerequisites

### ServiceNow Instance Requirements
| Requirement | Version |
|---|---|
| ServiceNow Version | Madrid or later (recommended: Vancouver+) |
| Service Portal Plugin | Must be activated (`com.glide.service-portal.com`) |
| App Engine Studio | Optional (for visual development) |

### Required Plugins (verify these are active):
- **Service Portal** (`com.glide.service-portal.com`)
- **Email** (`com.glide.email`)
- **UI Builder** (optional, for page editing)

### User Requirements:
- `admin` role on the target instance
- Access to Studio (`https://[instance].service-now.com/studio.do`)
- Access to Service Portal Designer (`$sp.do?fv=Portal Editor`)

---

## 2. Scoped Application Setup

### Step 2.1 — Create the Scoped Application

1. Navigate to **Studio** → **Create Application**
2. Fill in:
   - **Application Name:** `Sports Hall Booking System`
   - **Scope:** `x_snc_sphall`
   - **Version:** `1.0.0`
   - **Short Description:** Sports Hall Booking via Service Portal
3. Click **Create**

### Step 2.2 — Set Application Properties

Navigate to **System Applications > Applications** and open the app:

| Property | Value |
|---|---|
| Scope | `x_snc_sphall` |
| Vendor | Your Organization |
| Version | 1.0.0 |
| Active | ✅ Yes |
| Tables Accessible From | All application scopes |

---

## 3. Database Layer Deployment

Deploy tables in this order (due to reference dependencies):

### Step 3.1 — Create Tables

Navigate to **Studio > Create File > Table** for each:

#### Table 1: `x_snc_sphall_hall` (Sports Hall)

| Field | Type | Max Length | Mandatory |
|---|---|---|---|
| hall_name | String | 100 | ✅ |
| hall_type | Choice (see below) | — | ✅ |
| capacity | Integer | — | ✅ |
| location | String | 255 | ✅ |
| description | String | 1000 | ❌ |
| status | Choice (active/maintenance/inactive) | — | ✅ |
| image_url | URL | 500 | ❌ |
| amenities | String | 500 | ❌ |
| hourly_rate | Decimal | — | ❌ |
| requires_approval | Boolean | — | ✅ |

**Hall Type Choices:**
```
indoor_court=Indoor Court
outdoor_ground=Outdoor Ground
swimming_pool=Swimming Pool
gymnasium=Gymnasium
multipurpose=Multipurpose Hall
```

#### Table 2: `x_snc_sphall_booking` (Booking)

| Field | Type | Reference | Mandatory |
|---|---|---|---|
| number | String (auto) | — | ✅ |
| requested_by | Reference | sys_user | ✅ |
| sports_hall | Reference | x_snc_sphall_hall | ✅ |
| booking_date | Date | — | ✅ |
| start_time | Time | — | ✅ |
| end_time | Time | — | ✅ |
| purpose | String (1000) | — | ✅ |
| attendees | Integer | — | ❌ |
| status | Choice | — | ✅ |
| approved_by | Reference | sys_user | ❌ |
| approval_date | Date/Time | — | ❌ |
| rejection_reason | String (500) | — | ❌ |
| cancellation_reason | String (500) | — | ❌ |
| reminder_sent | Boolean | — | ✅ |
| reminder_10m_sent | Boolean | — | ✅ |
| requested_on | Date/Time | — | ✅ |

**Booking Status Choices:**
```
pending=Pending Approval
approved=Approved
rejected=Rejected
cancelled=Cancelled
completed=Completed
```

#### Table 3: `x_snc_sphall_time_slot` (Time Slot)

| Field | Type | Reference |
|---|---|---|
| hall | Reference | x_snc_sphall_hall |
| slot_date | Date | — |
| start_time | Time | — |
| end_time | Time | — |
| availability | Choice (available/booked) | — |
| booking | Reference | x_snc_sphall_booking |
| slot_label | String 100 | — |

#### Table 4: `x_snc_sphall_notification` (Notification Log)

| Field | Type | Reference |
|---|---|---|
| recipient | Reference | sys_user |
| booking | Reference | x_snc_sphall_booking |
| notification_type | String 50 | — |
| email_address | String 255 | — |
| message | String (max) | — |
| status | Choice (sent/failed) | — |
| sent_time | Date/Time | — |

---

## 4. Role & ACL Configuration

### Step 4.1 — Create Roles

Navigate to **User Administration > Roles**, create:

| Role Name | Description |
|---|---|
| `x_snc_sphall_admin` | Full system access. Manage halls, all bookings. |
| `x_snc_sphall_manager` | Approve/reject bookings, view all bookings. |
| `x_snc_sphall_user` | Create bookings, view own bookings. |

### Step 4.2 — Import ACL XML

1. Navigate to **System Update Sets > Retrieved Update Sets**
2. Import file: `acls/acls.xml`
3. Preview and commit the update set

### Step 4.3 — Assign Roles to Users

```
Admin role → IT Admins, Facility Managers
Manager role → Department Managers, Approvers
User role → All staff/students (or grant via Everyone role)
```

---

## 5. Script Includes

Create each Script Include in **Studio > Server Development > Script Includes**:

| Name | API Name | Access | File |
|---|---|---|---|
| BookingManager | `x_snc_sphall.BookingManager` | Public | `server_scripts/script_includes/BookingManager.js` |
| SlotAvailabilityChecker | `x_snc_sphall.SlotAvailabilityChecker` | Public | `server_scripts/script_includes/SlotAvailabilityChecker.js` |
| NotificationService | `x_snc_sphall.NotificationService` | Public | `server_scripts/script_includes/NotificationService.js` |
| SportsHallUtils | `x_snc_sphall.SportsHallUtils` | Public | `server_scripts/script_includes/SportsHallUtils.js` |
| ReportingService | `x_snc_sphall.ReportingService` | Public | `server_scripts/script_includes/ReportingService.js` |

> ⚠️ **Important:** Set **Accessible from** to `All application scopes` for all Script Includes so they can be called from portal widgets.

---

## 6. Business Rules

Create each Business Rule in **Studio > Server Development > Business Rules**:

| Name | Table | When | Order | File |
|---|---|---|---|---|
| `sphall_auto_generate_number` | x_snc_sphall_booking | Before Insert | 100 | `br_auto_generate_booking_number.js` |
| `sphall_validate_booking_dates` | x_snc_sphall_booking | Before Insert, Before Update | 150 | `br_validate_booking_dates.js` |
| `sphall_prevent_duplicate_booking` | x_snc_sphall_booking | Before Insert, Before Update | 200 | `br_prevent_duplicate_booking.js` |
| `sphall_update_hall_availability` | x_snc_sphall_booking | After Update | 300 | `br_update_hall_availability.js` |
| `sphall_mark_completed` | x_snc_sphall_booking | Async | 400 | `br_prevent_past_date_booking.js` |

---

## 7. Client Scripts

Create in **Studio > Client Development > Client Scripts**:

| Name | Table | Type | File |
|---|---|---|---|
| `sphall_booking_form_validation` | x_snc_sphall_booking | onSubmit | `cs_booking_form_validation.js` |
| `sphall_date_picker_restriction` | x_snc_sphall_booking | onChange (booking_date) | `cs_date_picker_restriction.js` |
| `sphall_slot_availability_check` | x_snc_sphall_booking | onChange (sports_hall, booking_date, start_time, end_time) | `cs_slot_availability_check.js` |

---

## 8. Scheduled Jobs

Create in **System Definition > Scheduled Jobs**:

### Job 1: Booking Reminder
| Setting | Value |
|---|---|
| Name | SPHALL — Daily Booking Reminder |
| Run | Daily |
| Time | 08:00 AM |
| Script | `server_scripts/scheduled_jobs/sj_booking_reminder.js` |

### Job 2: Slot Cleanup & Generation
| Setting | Value |
|---|---|
| Name | SPHALL — Daily Slot Cleanup |
| Run | Daily |
| Time | 01:00 AM |
| Script | `server_scripts/scheduled_jobs/sj_cleanup_expired_slots.js` |

### Job 3: 10-Minute Booking Reminder
| Setting | Value |
|---|---|
| Name | SPHALL — 10 Min Booking Reminder |
| Run | Periodically |
| Interval | 1 minute |
| Script | `server_scripts/scheduled_jobs/sj_booking_reminder_10m.js` |

---

## 9. Service Portal Setup

### Step 9.1 — Create the Portal

1. Navigate to **Service Portal > Portals**
2. Click **New**
3. Fill in:
   - **Title:** `Sports Hall Portal`
   - **URL Suffix:** `sphall`
   - **Homepage:** `sphall_home`
   - **Theme:** `sphall_theme`
4. Save

### Step 9.2 — Create Portal Theme

1. Navigate to **Service Portal > Themes > New**
2. **Name:** `Sports Hall Theme`
3. Add CSS Override — paste content from `portal/theme.css`

### Step 9.3 — Create Portal Pages

| Page ID | Page Title | Widget(s) |
|---|---|---|
| `sphall_home` | Sports Hall Home | sphall_hero_banner |
| `sphall_hall_listing` | Browse Halls | sphall_hall_listing |
| `sphall_booking` | Book a Hall | sphall_booking_form |
| `sphall_my_bookings` | My Bookings | sphall_my_bookings |
| `sphall_admin` | Admin Dashboard | sphall_admin_stats |

Create each page:
1. **Service Portal > Pages > New**
2. Set **ID** and **Title**
3. Open in the Page Designer
4. Drag the corresponding widget into the page

### Step 9.4 — Portal Navigation

Create navigation menu items under **Service Portal > Menus**:
```
Home          → ?id=sphall_home
Browse Halls  → ?id=sphall_hall_listing
Book a Hall   → ?id=sphall_booking
My Bookings   → ?id=sphall_my_bookings
Admin Panel   → ?id=sphall_admin (visible to admin/manager roles only)
```

---

## 10. Widget Deployment

For each widget, navigate to **Service Portal > Widgets > New**:

### Widget 1: Hero Banner
| Field | Value |
|---|---|
| Name | Sports Hall Hero Banner |
| ID | `sphall_hero_banner` |
| Body HTML Template | `portal/widgets/hero_banner/body.html` |
| Client Controller | `portal/widgets/hero_banner/client_controller.js` |
| Server Script | `portal/widgets/hero_banner/server_script.js` |

### Widget 2: Hall Listing Card
| Field | Value |
|---|---|
| Name | Sports Hall Listing |
| ID | `sphall_hall_listing` |
| Body HTML | `portal/widgets/hall_listing_card/body.html` |
| Client Controller | `portal/widgets/hall_listing_card/client_controller.js` |
| Server Script | `portal/widgets/hall_listing_card/server_script.js` |

### Widget 3: Booking Form
| Field | Value |
|---|---|
| Name | Sports Hall Booking Form |
| ID | `sphall_booking_form` |
| Body HTML | `portal/widgets/booking_form/body.html` |
| Client Controller | `portal/widgets/booking_form/client_controller.js` |
| Server Script | `portal/widgets/booking_form/server_script.js` |

### Widget 4: My Bookings
| Field | Value |
|---|---|
| Name | My Sports Hall Bookings |
| ID | `sphall_my_bookings` |
| Body HTML | `portal/widgets/my_bookings/body.html` |
| Client Controller | `portal/widgets/my_bookings/client_controller.js` |
| Server Script | `portal/widgets/my_bookings/server_script.js` |

### Widget 5: Admin Stats Dashboard
| Field | Value |
|---|---|
| Name | Sports Hall Admin Dashboard |
| ID | `sphall_admin_stats` |
| Body HTML | `portal/widgets/admin_stats/body.html` |
| Client Controller | `portal/widgets/admin_stats/client_controller.js` |
| Server Script | `portal/widgets/admin_stats/server_script.js` |

> 💡 **Note:** Add Chart.js to Admin Stats page header scripts:
> `<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>`

---

## 11. Email Notifications

Email is handled programmatically via `NotificationService.js` using `GlideEmailOutbound`.

Verify the following ServiceNow system properties are set:
- `glide.email.smtp.host` — SMTP server hostname
- `glide.email.smtp.port` — SMTP port (typically 587)
- `glide.email.outbound.enabled` — `true`

Test email sending:
```javascript
// Run in Scripts - Background
var notifier = new x_snc_sphall.NotificationService();
notifier.sendNotification({
  type: 'booking_reminder',
  booking_id: '<valid_booking_sys_id>',
  recipient: gs.getUserID()
});
```

---

## 12. Reports & Dashboard

### Step 12.1 — Import Reports

1. Navigate to **System Update Sets > Retrieved Update Sets**
2. Import `reports/reports.xml`
3. Preview → Commit

### Step 12.2 — Verify Reports

Navigate to **Reports > View/Run**. Confirm these exist:
- Bookings per Sports Hall (Bar)
- Monthly Booking Trend (Line)
- Pending Booking Requests (List)
- Cancelled Bookings (List)
- Most Popular Sports Halls (Pie)
- Booking Status Breakdown (Donut)

### Step 12.3 — Create Admin Dashboard

1. **Dashboards > New Dashboard**: `Sports Hall Admin Overview`
2. Add widgets:
   - Bookings per Hall (Bar chart)
   - Booking Status Breakdown (Donut)
   - Pending Requests (List)
   - Monthly Trend (Line)

---

## 13. System Properties

Create in **System Properties > Add a Property** (`x_snc_sphall.*`):

| Property | Default | Description |
|---|---|---|
| `x_snc_sphall.booking.prefix` | `SHB` | Prefix for auto-generated booking numbers |
| `x_snc_sphall.booking.start_number` | `1000` | First booking number |
| `x_snc_sphall.portal.announcement` | *(empty)* | Banner announcement text (optional) |
| `x_snc_sphall.cancellation.hours` | `2` | Minimum hours before start for cancellation |
| `x_snc_sphall.max.days.ahead` | `90` | Maximum days ahead a booking can be made |

---

## 14. Testing & Verification

### Smoke Test Checklist

Run after deployment to verify core functionality:

```
☐  Portal accessible at https://[instance].service-now.com/sphall
☐  Home page loads with hero banner
☐  Hall listing shows all active halls
☐  Booking form loads with hall selection
☐  Can submit a booking (status = pending)
☐  Admin dashboard shows pending bookings
☐  Manager can approve a booking
☐  Email received on booking creation
☐  Email received on booking approval
☐  My Bookings shows submitted booking
☐  Cancel button visible for pending bookings
☐  Duplicate booking is blocked
☐  Past date booking is blocked
☐  Scheduled jobs appear in Scheduled Jobs list
☐  Reports are visible under Reports > View/Run
☐  ACLs preventing unauthorized access
```

### Run ATF Tests

1. Navigate to **Automated Test Framework**
2. Import `tests/atf_booking_workflow.js` as a new ATF Script Step
3. Create Test Suite: `SPHALL Full Booking Flow`
4. Add the script as a step
5. Run and verify all assertions pass

---

## 15. Rollback Procedure

If deployment fails or causes issues:

### Quick Rollback Steps

1. **Deactivate all Business Rules:**
   - Navigate to `x_snc_sphall_booking.list` (all BRs) and uncheck Active

2. **Deactivate Scheduled Jobs:**
   - System Definition > Scheduled Jobs > filter by `SPHALL` > set Active = false

3. **Remove Portal Pages:**
   - Service Portal > Pages > delete `sphall_*` pages

4. **Revert Update Sets:**
   - System Update Sets > Retrieved Update Sets
   - Revert SPHALL update sets in reverse order

5. **Delete Tables** (⚠️ data loss!):
   - Only if necessary and no production data exists
   - System Definition > Tables > delete `x_snc_sphall_*`

> ⚠️ **CAUTION:** Deleting tables removes all records permanently. Always take a snapshot/backup before deployment on production.

---

## 📞 Support

| Role | Contact |
|---|---|
| Technical Lead | ServiceNow Admin Team |
| Facility Manager | Sports Hall Administration |
| System Admin | IT Infrastructure Team |

---

*Document last updated: 2026-07-18 | Sports Hall Booking System v1.0.0*
