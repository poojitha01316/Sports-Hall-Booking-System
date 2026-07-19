# 🗄️ Entity Relationship Diagram
## Sports Hall Booking System — Database Design

---

## ER Diagram

```mermaid
erDiagram
    SYS_USER {
        string sys_id PK
        string user_name
        string email
        string first_name
        string last_name
    }

    X_SNCA_SPHALL_HALL {
        string sys_id PK
        string hall_name
        string hall_type
        integer capacity
        string location
        html description
        string status
        string image_url
        string amenities
        decimal hourly_rate
        boolean requires_approval
    }

    X_SNCA_SPHALL_BOOKING {
        string sys_id PK
        string number
        reference requested_by FK
        reference sports_hall FK
        date booking_date
        time start_time
        time end_time
        string purpose
        integer attendees
        string status
        datetime requested_on
        reference approved_by FK
        datetime approval_date
        string rejection_reason
        string cancellation_reason
        boolean reminder_sent
        boolean reminder_10m_sent
    }

    X_SNCA_SPHALL_TIME_SLOT {
        string sys_id PK
        reference hall FK
        date slot_date
        time start_time
        time end_time
        string availability
        reference booking FK
        string slot_label
    }

    X_SNCA_SPHALL_NOTIFICATION {
        string sys_id PK
        reference recipient FK
        reference booking FK
        string message
        string notification_type
        string status
        datetime sent_time
        string email_address
    }

    SYS_USER ||--o{ X_SNCA_SPHALL_BOOKING : "requested_by"
    SYS_USER ||--o{ X_SNCA_SPHALL_BOOKING : "approved_by"
    SYS_USER ||--o{ X_SNCA_SPHALL_NOTIFICATION : "recipient"

    X_SNCA_SPHALL_HALL ||--o{ X_SNCA_SPHALL_BOOKING : "sports_hall"
    X_SNCA_SPHALL_HALL ||--o{ X_SNCA_SPHALL_TIME_SLOT : "hall"

    X_SNCA_SPHALL_BOOKING ||--o{ X_SNCA_SPHALL_TIME_SLOT : "booking"
    X_SNCA_SPHALL_BOOKING ||--o{ X_SNCA_SPHALL_NOTIFICATION : "booking"
```

---

## Table Descriptions

### `x_snc_sphall_hall` — Sports Hall
Stores master data for all sports facilities.

| Field | Type | Required | Description |
|---|---|---|---|
| `sys_id` | GUID | Yes (auto) | Primary key |
| `hall_name` | String(100) | Yes | Name of the sports hall |
| `hall_type` | Choice | Yes | indoor_court / outdoor_ground / swimming_pool / gymnasium / multipurpose |
| `capacity` | Integer | Yes | Max number of people |
| `location` | String(255) | Yes | Physical location/building |
| `description` | HTML | No | Detailed description with facilities |
| `status` | Choice | Yes | active / maintenance / inactive |
| `image_url` | URL | No | Hall image URL |
| `amenities` | String(500) | No | Comma-separated list of amenities |
| `hourly_rate` | Decimal | No | Hourly cost in USD |
| `requires_approval` | Boolean | No | Whether bookings need manager approval |

---

### `x_snc_sphall_booking` — Booking
Central booking record linking users to halls.

| Field | Type | Required | Description |
|---|---|---|---|
| `sys_id` | GUID | Yes (auto) | Primary key |
| `number` | String(20) | Auto | Auto-generated booking number (SHB1000) |
| `requested_by` | Reference(sys_user) | Yes | User who made the booking |
| `sports_hall` | Reference(hall) | Yes | Hall being booked |
| `booking_date` | Date | Yes | Date of booking |
| `start_time` | Time | Yes | Start time |
| `end_time` | Time | Yes | End time |
| `purpose` | String(500) | Yes | Purpose/reason for booking |
| `attendees` | Integer | No | Expected number of attendees |
| `status` | Choice | Yes | pending / approved / rejected / cancelled / completed |
| `requested_on` | DateTime | Auto | Submission timestamp |
| `approved_by` | Reference(sys_user) | No | Manager who approved/rejected |
| `approval_date` | DateTime | No | Approval/rejection timestamp |
| `rejection_reason` | String(1000) | No | Reason for rejection |
| `cancellation_reason` | String(500) | No | Reason for cancellation |
| `reminder_sent` | Boolean | Auto | Whether 24h reminder was sent |
| `reminder_10m_sent` | Boolean | Auto | Whether 10m reminder was sent |

---

### `x_snc_sphall_time_slot` — Time Slot
Granular slot availability for each hall on each date.

| Field | Type | Required | Description |
|---|---|---|---|
| `sys_id` | GUID | Yes (auto) | Primary key |
| `hall` | Reference(hall) | Yes | Related sports hall |
| `slot_date` | Date | Yes | Date of this slot |
| `start_time` | Time | Yes | Slot start time |
| `end_time` | Time | Yes | End time |
| `availability` | Choice | Yes | available / booked / blocked |
| `booking` | Reference(booking) | No | Booking that reserved this slot |
| `slot_label` | String(50) | No | Display label e.g. "09:00 AM - 10:00 AM" |

---

### `x_snc_sphall_notification` — Notification Log
Audit trail of all outbound notifications.

| Field | Type | Required | Description |
|---|---|---|---|
| `sys_id` | GUID | Yes (auto) | Primary key |
| `recipient` | Reference(sys_user) | Yes | Notification recipient |
| `booking` | Reference(booking) | No | Related booking |
| `message` | String(2000) | Yes | Notification message content |
| `notification_type` | Choice | Yes | booking_created / booking_approved / booking_rejected / booking_cancelled / booking_reminder / booking_reminder_10m |
| `status` | Choice | Yes | sent / failed |
| `sent_time` | DateTime | Auto | When the notification was sent |
| `email_address` | Email | No | Recipient's email (denormalized for audit) |

---

## Relationships Summary

| From | Relationship | To | Cardinality |
|---|---|---|---|
| `sys_user` | requested_by | `booking` | One-to-Many |
| `sys_user` | approved_by | `booking` | One-to-Many |
| `sys_user` | recipient | `notification` | One-to-Many |
| `hall` | has bookings | `booking` | One-to-Many |
| `hall` | has time slots | `time_slot` | One-to-Many |
| `booking` | occupies | `time_slot` | One-to-Many |
| `booking` | generates | `notification` | One-to-Many |

---

## Key Business Constraints

> [!IMPORTANT]
> **No Overlapping Bookings**: For a given hall + date, no two approved/pending bookings can overlap in time.

> [!IMPORTANT]
> **No Past-Date Bookings**: `booking_date` must be >= today's date at submission time.

> [!NOTE]
> **Cancellation Window**: Users can only cancel bookings ≥ 2 hours before the booking start time.

> [!NOTE]
> **Auto-Number**: The `number` field is auto-generated using a Business Rule on insert (SHB1000, SHB1001...).
