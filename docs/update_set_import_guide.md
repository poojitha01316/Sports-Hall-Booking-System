# 📦 Update Set Import Guide
## Sports Hall Booking System — ServiceNow Deployment Sequence

> **CRITICAL:** Import update sets in the exact order shown below.  
> Each set depends on the previous one. Importing out of order will cause reference errors.

---

## Pre-Import Checklist

Before importing any update set, verify:

```
☐  You have admin access to the target ServiceNow instance
☐  Service Portal plugin is active (com.glide.service-portal.com)
☐  Outbound email is configured (for notification testing)
☐  You have taken a snapshot/backup of the instance (for production)
```

---

## Import Sequence

### 📁 STEP 1 — Scoped Application
**Create manually in Studio first** (cannot be imported):

1. Navigate to `https://[instance].service-now.com/studio.do`
2. Click **Create Application**
3. Set:
   - **Name:** `Sports Hall Booking System`
   - **Scope:** `x_snc_sphall`
   - **Version:** `1.0.0`
4. Click **Create** and note the app sys_id

---

### 📁 STEP 2 — Database Tables
**Import:** `database/tables/` — Import each table XML in order:

| Order | File | Table Created |
|---|---|---|
| 2a | `x_snc_sphall_hall.xml` | Sports Hall |
| 2b | `x_snc_sphall_booking.xml` | Booking (references Hall) |
| 2c | `x_snc_sphall_time_slot.xml` | Time Slot (references Hall + Booking) |
| 2d | `x_snc_sphall_notification.xml` | Notification Log (references Booking) |

**How to import:**
1. Go to **System Update Sets > Retrieved Update Sets**
2. Click **Import Update Set from XML**
3. Upload the file → **Preview** → **Commit**

---

### 📁 STEP 3 — Roles
**Import:** `roles/roles.xml`

Creates roles:
- `x_snc_sphall_admin`
- `x_snc_sphall_manager`
- `x_snc_sphall_user`

---

### 📁 STEP 4 — System Properties
**Import:** `database/system_properties.xml`

Creates all 16 system properties. After import, navigate to:
`System Properties > [search sphall]` and update:
- `x_snc_sphall.notification.from_email` → your organization's email
- `x_snc_sphall.notification.from_name` → display name

---

### 📁 STEP 5 — Script Includes
**Create manually in Studio > Server Development > Script Includes:**

| Order | File | Class Name |
|---|---|---|
| 5a | `server_scripts/script_includes/SportsHallUtils.js` | SportsHallUtils |
| 5b | `server_scripts/script_includes/SlotAvailabilityChecker.js` | SlotAvailabilityChecker |
| 5c | `server_scripts/script_includes/NotificationService.js` | NotificationService |
| 5d | `server_scripts/script_includes/BookingManager.js` | BookingManager |
| 5e | `server_scripts/script_includes/ReportingService.js` | ReportingService |

> ⚠️ **Important:** Set **Accessible from** → `All application scopes` for all 5.

---

### 📁 STEP 6 — Business Rules
**Create manually in Studio > Server Development > Business Rules:**

| Order | File | When | Order |
|---|---|---|---|
| 6a | `br_set_requested_on.js` | Before Insert | 50 |
| 6b | `br_auto_generate_booking_number.js` | Before Insert | 100 |
| 6c | `br_validate_booking_dates.js` | Before Insert, Before Update | 150 |
| 6d | `br_prevent_duplicate_booking.js` | Before Insert, Before Update | 200 |
| 6e | `br_update_hall_availability.js` | After Update | 300 |
| 6f | `br_prevent_past_date_booking.js` | Async | 400 |

---

### 📁 STEP 7 — Client Scripts
**Create manually in Studio > Client Development > Client Scripts:**

| File | Table | Type |
|---|---|---|
| `cs_date_picker_restriction.js` | x_snc_sphall_booking | onChange (booking_date) |
| `cs_slot_availability_check.js` | x_snc_sphall_booking | onChange (sports_hall, start_time, end_time) |
| `cs_booking_form_validation.js` | x_snc_sphall_booking | onSubmit |

---

### 📁 STEP 8 — ACLs
**Import:** `acls/acls.xml`

Imports all 13 ACL rules. After import:
1. Preview the update set
2. Verify all ACLs show no conflicts
3. Commit

---

### 📁 STEP 9 — Scheduled Jobs
**Create manually in System Definition > Scheduled Jobs > New:**

| Name | Script File | Schedule |
|---|---|---|
| SPHALL — Booking Reminder | `sj_booking_reminder.js` | Daily @ 08:00 |
| SPHALL — Slot Cleanup | `sj_cleanup_expired_slots.js` | Daily @ 01:00 |

---

### 📁 STEP 10 — Sample Data (Optional — DEV/TEST only)
**Import:** `database/sample_data/sample_halls.xml`  
**Import:** `database/sample_data/sample_bookings.xml`

> ⚠️ Do **NOT** import sample data to production.

---

### 📁 STEP 11 — Portal Theme & Widgets

#### 11a — Create Theme
1. **Service Portal > Themes > New**
2. Name: `Sports Hall Theme`
3. Paste content from `portal/theme.css` into CSS Override field
4. Save and note the sys_id

#### 11b — Create Widgets
Create each widget at **Service Portal > Widgets > New**:

| Widget ID | Display Name | Files |
|---|---|---|
| `sphall_hero_banner` | Sports Hall Hero Banner | `portal/widgets/hero_banner/` |
| `sphall_hall_listing` | Sports Hall Listing | `portal/widgets/hall_listing_card/` |
| `sphall_hall_detail` | Hall Details | `portal/widgets/hall_detail/` |
| `sphall_booking_form` | Booking Form | `portal/widgets/booking_form/` |
| `sphall_my_bookings` | My Bookings | `portal/widgets/my_bookings/` |
| `sphall_admin_stats` | Admin Dashboard | `portal/widgets/admin_stats/` |
| `sphall_hall_management` | Hall Management | `portal/widgets/hall_management/` |
| `sphall_booking_detail` | Booking Detail | `portal/widgets/booking_detail/` |
| `sphall_notification_history` | Notification History | `portal/widgets/notification_history/` |

For each widget, paste:
- **Body HTML Template** → from `body.html`
- **Client Controller** → from `client_controller.js`
- **Server Script** → from `server_script.js`

#### 11c — Admin Stats: Add Chart.js
On the `sphall_admin_stats` widget, add to **Page Head Scripts**:
```html
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
```

---

### 📁 STEP 12 — Portal Pages
**Import:** `portal/portal_pages.xml`

Creates all 9 portal pages with widget instances.  
After import, verify pages exist at **Service Portal > Pages**.

---

### 📁 STEP 13 — Reports
**Import:** `reports/reports.xml`

Creates 6 reports. Verify at **Reports > View/Run**:
- Bookings per Sports Hall (Bar)
- Monthly Booking Trend (Line)
- Pending Booking Requests (List)
- Cancelled Bookings (List)
- Most Popular Sports Halls (Pie)
- Booking Status Breakdown (Donut)

---

### 📁 STEP 14 — Assign Roles to Users

Navigate to **User Administration > Users**, for each user assign:

```
Admin role      → IT/Facility Admins
Manager role    → Department Managers, Approvers
User role       → All staff/students
```

Or assign via Group:
1. **User Administration > Groups > New**
2. Create `SPHALL Admins`, `SPHALL Managers`, `SPHALL Users`
3. Add role to each group
4. Add users to appropriate groups

---

## ✅ Post-Import Verification

Run this checklist after all imports:

```
☐  Portal accessible at https://[instance].service-now.com/sphall
☐  Hero banner loads with correct stats
☐  Hall listing shows sample halls (if sample data imported)
☐  Booking form submits successfully → booking record created
☐  Booking number auto-generated (SHB1000...)
☐  Duplicate booking blocked with clear error
☐  Past date booking blocked
☐  Manager can approve booking from Admin Dashboard
☐  Email sent on booking creation (check notification log table)
☐  My Bookings shows user's bookings
☐  Cancel button visible and functional
☐  Admin Dashboard shows KPI cards and charts
☐  Hall Management page accessible to admins only
☐  Reports visible under Reports > View/Run
☐  ACL: regular user cannot access admin page
☐  ATF test passes (run atf_booking_workflow.js)
```

---

## 🔁 Rollback Instructions

If anything goes wrong:

1. **Revert Update Sets** (in reverse import order):
   - System Update Sets > Retrieved Update Sets
   - Select each SPHALL update set → Revert

2. **Disable Business Rules** if causing issues:
   - Navigate to `x_snc_sphall_booking.config` → Business Rules
   - Set Active = false for all SPHALL rules

3. **Delete Sample Data** (if loaded in error):
   ```
   DELETE FROM x_snc_sphall_booking WHERE number LIKE 'SHB%'
   DELETE FROM x_snc_sphall_hall WHERE hall_name LIKE '%Test%'
   ```

---

## 📞 Support Contacts

| Role | Contact |
|---|---|
| ServiceNow Admin | IT Infrastructure Team |
| Application Owner | Sports Hall Administration |
| Technical Lead | Platform Engineering |

---

*Sports Hall Booking System v1.0.0 — Deployment Guide — 2026*
