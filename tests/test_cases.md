# 🏟️ Sports Hall Booking System
## Complete Test Cases — Phase 7

---

## Test Case Structure

Each test case follows this format:
- **TC-ID**: Unique test identifier
- **Category**: Positive / Negative / Boundary / Security / Performance
- **Description**: What is being tested
- **Pre-conditions**: System state before test
- **Steps**: Test execution steps
- **Expected Result**: What should happen
- **Pass/Fail Criteria**

---

## ✅ POSITIVE TEST CASES

### TC-P001 — Successful Hall Booking
| Field | Value |
|---|---|
| Category | Positive |
| Component | Booking Form |
| Priority | Critical |

**Pre-conditions:** User has `x_snc_sphall_user` role. Hall "Main Basketball Court" is active. No existing bookings for July 25, 2026, 09:00–11:00.

**Steps:**
1. Navigate to Service Portal → Sports Hall → Browse All Halls
2. Click "Book Now" on Main Basketball Court
3. Select Date: July 25, 2026
4. Select Start Time: 09:00 AM
5. Select End Time: 11:00 AM
6. Enter Purpose: "Team basketball practice session"
7. Enter Attendees: 12
8. Click "Submit Booking Request"

**Expected Result:** Booking SHB10XX is created with status "Pending Approval". User receives confirmation email. Booking appears in My Bookings.

**Pass Criteria:** ✅ Booking record created, number auto-generated, email sent, status = pending.

---

### TC-P002 — Manager Approval Flow
| Field | Value |
|---|---|
| Category | Positive |
| Component | Approval Workflow |
| Priority | Critical |

**Pre-conditions:** Booking SHB1002 exists with status "Pending". User has `x_snc_sphall_manager` role.

**Steps:**
1. Login as manager
2. Navigate to Admin Dashboard
3. Find SHB1002 in Pending Approvals table
4. Click "✓ Approve"
5. Confirm the action

**Expected Result:** Booking status changes to "Approved". Requester receives approval email. Slot marked as "booked" in time_slot table.

**Pass Criteria:** ✅ Status = approved, email sent, approval_date set, approved_by = manager.

---

### TC-P003 — Booking Cancellation (Within Window)
| Field | Value |
|---|---|
| Category | Positive |
| Component | Cancellation |
| Priority | High |

**Pre-conditions:** Booking SHB1006 is approved, start time is 4+ hours away.

**Steps:**
1. Navigate to My Bookings
2. Find SHB1006 (status: Approved)
3. Click "Cancel"
4. Enter cancellation reason: "Emergency meeting conflict"
5. Confirm cancellation

**Expected Result:** Booking status = cancelled. Time slot released. Cancellation email sent.

**Pass Criteria:** ✅ Status = cancelled, slot available, email sent.

---

### TC-P004 — Hall Listing with Filters
| Field | Value |
|---|---|
| Category | Positive |
| Component | Hall Listing UI |
| Priority | Medium |

**Steps:**
1. Navigate to Browse All Halls
2. Select filter: Hall Type = "Swimming Pool"
3. Enter search: "Olympic"
4. Sort by: Capacity ↑

**Expected Result:** Only Swimming Pool halls matching "Olympic" shown, sorted by capacity.

**Pass Criteria:** ✅ Only relevant halls visible, filter chips highlighted, count badge updated.

---

### TC-P005 — Auto-Number Generation
| Field | Value |
|---|---|
| Category | Positive |
| Component | Business Rule |
| Priority | Critical |

**Steps:**
1. Submit a new booking via the portal form
2. Check the created booking record

**Expected Result:** Number field auto-populated with sequential value (e.g., SHB1011 if last was SHB1010).

**Pass Criteria:** ✅ Number field = SHB{sequential}, not blank, unique.

---

### TC-P006 — 24-Hour Reminder Email
| Field | Value |
|---|---|
| Category | Positive |
| Component | Scheduled Job |
| Priority | High |

**Pre-conditions:** Approved booking exists for tomorrow (today + 1).

**Steps:**
1. Manually run `sj_booking_reminder` scheduled job
2. Check notification log table
3. Check user's email

**Expected Result:** Reminder email sent to booking owner. `reminder_sent` field set to `true`.

**Pass Criteria:** ✅ Email sent, reminder_sent = true, notification log entry created.

---

### TC-P007 — Admin Dashboard Stats Accuracy
| Field | Value |
|---|---|
| Category | Positive |
| Component | Admin Dashboard |
| Priority | Medium |

**Steps:**
1. Note current pending booking count
2. Submit a new booking via portal
3. Refresh Admin Dashboard

**Expected Result:** "Pending Approvals" KPI increments by 1. Chart updates on refresh.

**Pass Criteria:** ✅ KPI count accurate, recent activity list updated.

---

### TC-P008 — 10-Minute Booking Reminder
| Field | Value |
|---|---|
| Category | Positive |
| Component | Scheduled Job |
| Priority | High |

**Pre-conditions:** Approved booking exists starting in exactly 9 minutes. `reminder_10m_sent` is `false`.

**Steps:**
1. Manually run `sj_booking_reminder_10m` scheduled job
2. Check notification log table
3. Check user's email

**Expected Result:** Quick reminder email sent to booking owner. `reminder_10m_sent` field set to `true`.

**Pass Criteria:** ✅ Email sent, reminder_10m_sent = true, notification log entry created with type `booking_reminder_10m`.

---

## ❌ NEGATIVE TEST CASES

### TC-N001 — Duplicate / Overlapping Booking
| Field | Value |
|---|---|
| Category | Negative |
| Component | Business Rule |
| Priority | Critical |

**Pre-conditions:** Booking exists for Basketball Court on July 22, 09:00–11:00 (approved).

**Steps:**
1. Attempt to book Basketball Court on July 22, 09:30–10:30

**Expected Result:** Error message: "This time slot overlaps with an existing booking."

**Pass Criteria:** ✅ Second booking blocked, error shown, no record created.

---

### TC-N002 — Past Date Booking
| Field | Value |
|---|---|
| Category | Negative |
| Component | Business Rule + Client Script |
| Priority | Critical |

**Steps:**
1. On booking form, enter booking_date = yesterday
2. Attempt to submit

**Expected Result:** Client-side error shown immediately. Server-side business rule also blocks if bypassed.

**Pass Criteria:** ✅ Blocked at client AND server. No record created.

---

### TC-N003 — End Time Before Start Time
| Field | Value |
|---|---|
| Category | Negative |
| Component | Validation |
| Priority | High |

**Steps:**
1. Set start_time = 14:00
2. Set end_time = 12:00
3. Submit

**Expected Result:** Error: "End time must be after start time."

**Pass Criteria:** ✅ Form submission blocked, clear error message shown.

---

### TC-N004 — Cancellation Too Late (< 2 Hours)
| Field | Value |
|---|---|
| Category | Negative |
| Component | Cancellation Business Logic |
| Priority | High |

**Pre-conditions:** Booking starts in 1 hour 50 minutes.

**Steps:**
1. Navigate to My Bookings
2. Attempt to cancel the booking

**Expected Result:** Cancel button not shown. If API called directly: "Bookings can only be cancelled at least 2 hours before start time."

**Pass Criteria:** ✅ Cancel button hidden, server rejects direct API call.

---

### TC-N005 — Unauthorized Booking Access
| Field | Value |
|---|---|
| Category | Negative — Security |
| Component | ACL |
| Priority | Critical |

**Steps:**
1. Login as User A
2. Attempt to access User B's booking via direct URL `?id=sphall_booking_detail&bookingId=SHB1001`

**Expected Result:** Access denied. User A cannot see User B's booking.

**Pass Criteria:** ✅ Record not returned (ACL blocks), empty page or "Access denied" shown.

---

### TC-N006 — Hall Capacity Exceeded
| Field | Value |
|---|---|
| Category | Negative |
| Component | Validation |
| Priority | Medium |

**Pre-conditions:** Hall capacity = 50.

**Steps:**
1. Book a hall and set attendees = 75

**Expected Result:** Warning shown: "Exceeds hall capacity of 50 people." Form submission blocked.

**Pass Criteria:** ✅ Error shown, booking blocked.

---

### TC-N007 — Non-Admin Cannot Delete Hall
| Field | Value |
|---|---|
| Category | Negative — Security |
| Component | ACL |
| Priority | High |

**Steps:**
1. Login as user with `x_snc_sphall_user` role
2. Attempt to DELETE a hall record via REST API:
   `DELETE /api/now/table/x_snc_sphall_hall/{sys_id}`

**Expected Result:** HTTP 403 Forbidden. Hall not deleted.

**Pass Criteria:** ✅ 403 returned, record unchanged.

---

### TC-N008 — Invalid Purpose (Too Short)
| Field | Value |
|---|---|
| Category | Negative |
| Component | Validation |
| Priority | Low |

**Steps:**
1. Submit booking with purpose = "Play"

**Expected Result:** Error: "Purpose is required (minimum 10 characters)."

**Pass Criteria:** ✅ Validation fails, form not submitted.

---

## 📐 BOUNDARY TEST CASES

### TC-B001 — Booking Exactly 90 Days Ahead
| Field | Value |
|---|---|
| Category | Boundary |
| Priority | Medium |

**Steps:** Submit booking with date = today + 90 days.

**Expected Result:** Booking accepted (boundary inclusive).

---

### TC-B002 — Booking 91 Days Ahead
| Field | Value |
|---|---|
| Category | Boundary |
| Priority | Medium |

**Steps:** Submit booking with date = today + 91 days.

**Expected Result:** Error: "Cannot book more than 90 days in advance."

---

### TC-B003 — Exactly 2-Hour Cancellation Window
| Field | Value |
|---|---|
| Category | Boundary |
| Priority | High |

**Steps:** Cancel a booking where start time is exactly 2 hours away.

**Expected Result:** Cancellation accepted (boundary inclusive: ≥ 2 hours).

---

### TC-B004 — Booking Duration of Exactly 1 Hour
| Field | Value |
|---|---|
| Category | Boundary |
| Priority | Medium |

**Steps:** Book from 09:00 to 10:00 (exactly 1 hour).

**Expected Result:** Booking accepted.

---

### TC-B005 — Maximum Attendees = Hall Capacity
| Field | Value |
|---|---|
| Category | Boundary |
| Priority | Low |

**Steps:** Set attendees = hall.capacity exactly.

**Expected Result:** No error. Booking proceeds.

---

## 🔒 SECURITY TEST CASES

### TC-S001 — SQL Injection in Purpose Field
| Field | Value |
|---|---|
| Category | Security |
| Priority | Critical |

**Steps:** Enter `'; DROP TABLE x_snc_sphall_booking; --` in purpose field and submit.

**Expected Result:** Input treated as plain text string. No database modification. GlideRecord prevents SQL injection by design.

---

### TC-S002 — XSS in Hall Name
| Field | Value |
|---|---|
| Category | Security |
| Priority | Critical |

**Steps:** Attempt to save hall_name = `<script>alert('XSS')</script>` via API.

**Expected Result:** Text encoded when displayed. Script does not execute.

---

### TC-S003 — REST API Without Authentication
| Field | Value |
|---|---|
| Category | Security |
| Priority | Critical |

**Steps:** Call `GET /api/x_snc_sphall/halls` without `Authorization` header.

**Expected Result:** HTTP 401 Unauthorized.

---

### TC-S004 — Manager Cannot Delete Hall
| Field | Value |
|---|---|
| Category | Security |
| Priority | High |

**Steps:** Login as manager, attempt `DELETE /api/now/table/x_snc_sphall_hall/{sys_id}`.

**Expected Result:** HTTP 403 Forbidden.

---

## ⚡ PERFORMANCE TEST CASES

### TC-PERF001 — Hall Listing Page Load
| Field | Value |
|---|---|
| Category | Performance |
| Priority | Medium |

**Target:** Page loads within 2 seconds with 100+ hall records.

**Method:** Load hall listing page with 100 hall records, measure Time to First Byte (TTFB) and DOM ready.

**Pass Criteria:** ✅ Page load < 2 seconds.

---

### TC-PERF002 — Conflict Check Response Time
| Field | Value |
|---|---|
| Category | Performance |
| Priority | High |

**Target:** Conflict check API response < 500ms.

**Method:** Call `checkConflict` with 1000 existing bookings in the table.

**Pass Criteria:** ✅ Response < 500ms using GlideAggregate (not full record scan).

---

### TC-PERF003 — Admin Dashboard with 1000 Bookings
| Field | Value |
|---|---|
| Category | Performance |
| Priority | Medium |

**Target:** Admin dashboard loads within 3 seconds with 1000 booking records.

**Pass Criteria:** ✅ All KPIs computed via GlideAggregate, chart renders within 3s.

---

## 📋 TEST SUMMARY TABLE

| TC-ID | Category | Component | Priority | Status |
|---|---|---|---|---|
| TC-P001 | Positive | Booking Form | Critical | 🔲 Pending |
| TC-P002 | Positive | Approval Workflow | Critical | 🔲 Pending |
| TC-P003 | Positive | Cancellation | High | 🔲 Pending |
| TC-P004 | Positive | Hall Listing UI | Medium | 🔲 Pending |
| TC-P005 | Positive | Auto-Number | Critical | 🔲 Pending |
| TC-P006 | Positive | Scheduled Job | High | 🔲 Pending |
| TC-P007 | Positive | Admin Dashboard | Medium | 🔲 Pending |
| TC-P008 | Positive | Scheduled Job | High | 🔲 Pending |
| TC-N001 | Negative | Overlap Check | Critical | 🔲 Pending |
| TC-N002 | Negative | Past Date | Critical | 🔲 Pending |
| TC-N003 | Negative | Time Validation | High | 🔲 Pending |
| TC-N004 | Negative | Cancel Window | High | 🔲 Pending |
| TC-N005 | Negative | ACL Security | Critical | 🔲 Pending |
| TC-N006 | Negative | Capacity Check | Medium | 🔲 Pending |
| TC-N007 | Negative | Delete Security | High | 🔲 Pending |
| TC-N008 | Negative | Purpose Validation | Low | 🔲 Pending |
| TC-B001 | Boundary | 90-Day Limit | Medium | 🔲 Pending |
| TC-B002 | Boundary | 91-Day Limit | Medium | 🔲 Pending |
| TC-B003 | Boundary | Cancel Window | High | 🔲 Pending |
| TC-B004 | Boundary | Min Duration | Medium | 🔲 Pending |
| TC-B005 | Boundary | Max Attendees | Low | 🔲 Pending |
| TC-S001 | Security | SQL Injection | Critical | 🔲 Pending |
| TC-S002 | Security | XSS | Critical | 🔲 Pending |
| TC-S003 | Security | REST Auth | Critical | 🔲 Pending |
| TC-S004 | Security | Role ACL | High | 🔲 Pending |
| TC-PERF001 | Performance | Page Load | Medium | 🔲 Pending |
| TC-PERF002 | Performance | Conflict Check | High | 🔲 Pending |
| TC-PERF003 | Performance | Admin Dashboard | Medium | 🔲 Pending |
