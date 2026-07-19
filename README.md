# 🏟️ Sports Hall Booking System
### Enterprise ServiceNow Service Portal Application

[![ServiceNow](https://img.shields.io/badge/Platform-ServiceNow-0eb271?style=for-the-badge)](https://www.servicenow.com/)
[![Scope](https://img.shields.io/badge/Scope-Scoped_App-blue?style=for-the-badge)]()
[![Version](https://img.shields.io/badge/Version-1.0.0-green?style=for-the-badge)]()
[![Status](https://img.shields.io/badge/Status-Production_Ready-success?style=for-the-badge)]()

---

## 📋 Overview

The **Sports Hall Booking System** is a production-ready ServiceNow scoped application that enables employees, students, and staff to book sports facilities through a modern, responsive Service Portal. The system replaces manual booking processes with a fully automated digital workflow featuring real-time availability checks, manager approvals, and email notifications.

---

## 🚀 Features

### 👤 User Features
- Browse available sports halls with images and details
- Real-time slot availability checking
- Online booking with date/time selection
- Booking history and status tracking
- Booking cancellation (up to 2 hours before)
- Email notifications throughout the lifecycle

### 👑 Admin Features
- Full hall management (CRUD)
- Time slot configuration
- Approve/reject bookings
- Analytics dashboard with charts
- Usage reports and trends
- User management

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| Platform | ServiceNow (Quebec+) |
| Frontend | Service Portal, AngularJS, Bootstrap 3, CSS3 |
| Backend | GlideRecord, Script Includes, Business Rules |
| Workflows | Flow Designer |
| Notifications | Email Notifications, Notification Scripts |
| Security | Role-based ACLs, Scoped App |
| Reports | ServiceNow Reports, Chart.js |

---

## 📁 Project Structure

```
Sports Hall – 10 Min Reminder/
├── README.md                      ← This file
├── docs/                          ← All documentation
│   ├── architecture_diagram.md
│   ├── er_diagram.md
│   ├── workflow_diagram.md
│   ├── deployment_guide.md
│   ├── user_manual.md
│   ├── admin_manual.md
│   └── api_documentation.md
├── database/                      ← Table definitions & sample data
│   ├── tables/
│   └── sample_data/
├── roles/                         ← Role definitions
├── acls/                          ← Access Control Lists
├── portal/                        ← Service Portal configuration
│   ├── pages/                     ← Portal page XMLs
│   └── widgets/                   ← AngularJS widget code
├── server_scripts/                ← Server-side scripts
│   ├── business_rules/
│   ├── script_includes/
│   └── scheduled_jobs/
├── client_scripts/                ← Client-side scripts
├── ui_policies/                   ← UI Policy definitions
├── flows/                         ← Flow Designer flows
├── notifications/                 ← Email notification templates
├── rest_api/                      ← Scripted REST API
├── reports/                       ← Report definitions
└── tests/                         ← Test cases & ATF scripts
```

---

## ⚙️ Scoped Application Details

| Property | Value |
|---|---|
| Application Name | Sports Hall Booking System |
| Scope | `x_snc_sphall` |
| Version | 1.0.0 |
| Tables Prefix | `x_snc_sphall_` |
| Roles Prefix | `x_snc_sphall_` |

---

## 👥 Roles

| Role | Description |
|---|---|
| `x_snc_sphall_admin` | Full system access — manage halls, slots, approve/reject, view reports |
| `x_snc_sphall_manager` | Approve/reject bookings, view reports |
| `x_snc_sphall_user` | Browse halls, submit/view/cancel own bookings |

---

## 📊 Custom Tables

| Table Name | Label | Description |
|---|---|---|
| `x_snc_sphall_hall` | Sports Hall | Stores hall information |
| `x_snc_sphall_booking` | Booking | Stores booking records |
| `x_snc_sphall_time_slot` | Time Slot | Stores slot availability |
| `x_snc_sphall_notification` | Notification Log | Stores notification audit trail |

---

## 🚦 Booking Workflow

```
User Submits Booking
       ↓
Business Rules Validate
  (no duplicates, no past dates, no overlaps)
       ↓
Flow Designer Triggers
       ↓
Manager Receives Approval Request
       ↓
    Approved?
   /         \
Yes           No
 ↓             ↓
Confirmation  Rejection
Email Sent    Email Sent
       ↓
Hall Availability Updated
       ↓
24h Reminder Email Sent
```

---

## 🔧 Deployment

See [docs/deployment_guide.md](docs/deployment_guide.md) for step-by-step instructions.

**Quick Start:**
1. Import `database/tables/*.xml` as Update Sets
2. Import `roles/roles.xml`
3. Import `acls/acls.xml`
4. Import `portal/` files
5. Import `server_scripts/` and `client_scripts/`
6. Import `flows/` and `notifications/`
7. Load sample data from `database/sample_data/`
8. Configure portal theme

---

## 📚 Documentation

| Document | Description |
|---|---|
| [Architecture Diagram](docs/architecture_diagram.md) | System architecture overview |
| [ER Diagram](docs/er_diagram.md) | Database entity relationships |
| [Workflow Diagram](docs/workflow_diagram.md) | Booking process flow |
| [Deployment Guide](docs/deployment_guide.md) | Step-by-step setup |
| [User Manual](docs/user_manual.md) | End-user instructions |
| [Admin Manual](docs/admin_manual.md) | Administrator instructions |
| [API Documentation](docs/api_documentation.md) | REST API reference |

---

## 🔒 Security

- All tables protected by role-based ACLs
- Scoped app isolation prevents unauthorized access
- Input validation on all forms (client + server side)
- REST APIs require authentication

---

## 📞 Support

For issues or questions, refer to the Admin Manual or contact your ServiceNow administrator.

---

*Generated for ServiceNow PDI/Enterprise deployment — Version 1.0.0*
