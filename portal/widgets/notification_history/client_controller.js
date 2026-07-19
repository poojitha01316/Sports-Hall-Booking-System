/**
 * Notification History — Client Controller
 */
function NotifHistoryController() {
  'use strict';
  var c = this;

  c.getTypeLabel = function(type) {
    return {
      'booking_created':  'Booking Confirmation',
      'booking_approved': 'Booking Approved',
      'booking_rejected': 'Booking Rejected',
      'booking_cancelled':'Booking Cancelled',
      'booking_reminder': '24h Reminder',
      'booking_reminder_10m': '10m Reminder'
    }[type] || type;
  };

  c.getTypeIcon = function(type) {
    return {
      'booking_created':  '📧',
      'booking_approved': '✅',
      'booking_rejected': '❌',
      'booking_cancelled':'🚫',
      'booking_reminder': '⏰',
      'booking_reminder_10m': '⏰'
    }[type] || '📋';
  };

  c.getTypeClass = function(type) {
    return {
      'booking_created':  'created',
      'booking_approved': 'approved',
      'booking_rejected': 'rejected',
      'booking_cancelled':'cancelled',
      'booking_reminder': 'reminder',
      'booking_reminder_10m': 'reminder'
    }[type] || 'created';
  };

  c.formatDateTime = function(dt) {
    if (!dt) return '';
    return new Date(dt).toLocaleString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };
}
