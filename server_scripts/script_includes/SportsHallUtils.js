/**
 * ============================================================
 * SCRIPT INCLUDE: SportsHallUtils
 * Application: x_snc_sphall
 * Access: Public
 * Description: General utility functions shared across the
 *              Sports Hall Booking System.
 * ============================================================
 */
var SportsHallUtils = Class.create();

SportsHallUtils.prototype = {
  initialize: function() {},

  // ==================== DATE/TIME HELPERS ====================
  /**
   * Converts HH:MM:SS to "H:MM AM/PM"
   */
  formatTime: function(timeStr) {
    if (!timeStr) return '';
    var parts = timeStr.split(':');
    var h = parseInt(parts[0], 10);
    var m = parts[1] || '00';
    var ampm = h < 12 ? 'AM' : 'PM';
    h = h % 12 || 12;
    return h + ':' + m + ' ' + ampm;
  },

  /**
   * Converts YYYY-MM-DD to "Mon DD, YYYY"
   */
  formatDate: function(dateStr) {
    if (!dateStr) return '';
    var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var parts = dateStr.split('-');
    return months[parseInt(parts[1], 10) - 1] + ' ' + parseInt(parts[2], 10) + ', ' + parts[0];
  },

  /**
   * Returns duration in hours between two HH:MM:SS time strings.
   */
  getDurationHours: function(startTime, endTime) {
    if (!startTime || !endTime) return 0;
    var s = parseInt(startTime.split(':')[0], 10);
    var e = parseInt(endTime.split(':')[0], 10);
    return Math.max(0, e - s);
  },

  /**
   * Returns true if the given date string is today or in the future.
   */
  isFutureDate: function(dateStr) {
    var bookDate = new GlideDate();
    bookDate.setValue(dateStr);
    var today = new GlideDate();
    return bookDate.compareTo(today) >= 0;
  },

  /**
   * Pads a number with leading zeros.
   */
  padStart: function(num, size) {
    var s = String(num);
    while (s.length < size) { s = '0' + s; }
    return s;
  },

  // ==================== BOOKING HELPERS ====================
  /**
   * Returns a user-friendly label for booking status.
   */
  getStatusLabel: function(status) {
    var labels = {
      'pending':   'Pending Approval',
      'approved':  'Approved',
      'rejected':  'Rejected',
      'cancelled': 'Cancelled',
      'completed': 'Completed'
    };
    return labels[status] || status;
  },

  /**
   * Returns a user-friendly label for hall type.
   */
  getHallTypeLabel: function(type) {
    var labels = {
      'indoor_court':   'Indoor Court',
      'outdoor_ground': 'Outdoor Ground',
      'swimming_pool':  'Swimming Pool',
      'gymnasium':      'Gymnasium',
      'multipurpose':   'Multipurpose Hall'
    };
    return labels[type] || type;
  },

  /**
   * Generates a summary description of a booking for notification/display.
   */
  buildBookingSummary: function(bookingId) {
    var bookGr = new GlideRecord('x_snc_sphall_booking');
    if (!bookGr.get(bookingId)) { return ''; }
    return bookGr.getValue('number') + ' | ' +
           bookGr.getDisplayValue('sports_hall') + ' | ' +
           this.formatDate(bookGr.getValue('booking_date')) + ' | ' +
           this.formatTime(bookGr.getValue('start_time')) + ' – ' +
           this.formatTime(bookGr.getValue('end_time'));
  },

  // ==================== SYSTEM UTILITIES ====================
  /**
   * Returns a comma-separated list of users with a given role.
   */
  getUsersByRole: function(roleName) {
    var users = [];
    var roleGr = new GlideRecord('sys_user_has_role');
    roleGr.addQuery('role.name', roleName);
    roleGr.addQuery('user.active', true);
    roleGr.query();
    while (roleGr.next()) {
      users.push(roleGr.getValue('user'));
    }
    return users;
  },

  /**
   * Retrieves a system property value with a fallback default.
   */
  getProp: function(key, defaultVal) {
    return gs.getProperty('x_snc_sphall.' + key, defaultVal || '');
  },

  /**
   * Logs an info message with SPHALL prefix.
   */
  log: function(msg) {
    gs.info('SPHALL: ' + msg);
  },

  /**
   * Logs an error with SPHALL prefix.
   */
  error: function(msg) {
    gs.error('SPHALL ERROR: ' + msg);
  },

  // ==================== AUTO-NUMBER ====================
  /**
   * Generates the next booking number in sequence (SHB1000, SHB1001...).
   * Called from Business Rule on before insert.
   */
  generateBookingNumber: function() {
    var prefix = this.getProp('booking.prefix', 'SHB');
    var startNum = parseInt(this.getProp('booking.start_number', '1000'), 10);

    var ag = new GlideAggregate('x_snc_sphall_booking');
    ag.addAggregate('MAX', 'number');
    ag.query();

    var nextNum = startNum;
    if (ag.next()) {
      var maxNum = ag.getAggregate('MAX', 'number');
      if (maxNum) {
        var extracted = parseInt(maxNum.replace(prefix, ''), 10);
        if (!isNaN(extracted)) {
          nextNum = extracted + 1;
        }
      }
    }
    return prefix + nextNum;
  },

  type: 'SportsHallUtils'
};
