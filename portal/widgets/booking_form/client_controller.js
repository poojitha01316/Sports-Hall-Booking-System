/**
 * ============================================================
 * WIDGET: Booking Form — Client Controller
 * Widget ID: sphall_booking_form
 * ============================================================
 */
function BookingFormController($scope, $location, $http, spUtil, $timeout) {
  'use strict';

  var c = this;

  // ==================== INITIALIZATION ====================
  c.init = function() {
    // Set min date to today, max date to 90 days ahead
    var today = new Date();
    var maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 90);

    c.data.minDate = today.toISOString().split('T')[0];
    c.data.maxDate = maxDate.toISOString().split('T')[0];
    c.data.slots   = c.data.slots || [];
    c.data.conflictWarning = false;
    c.data.submitting      = false;
    c.data.submitSuccess   = false;
    c.data.submitError     = false;

    // Initialize form
    c.form = {
      hall_sys_id:  c.data.preselectedHallId || '',
      booking_date: '',
      start_time:   '',
      end_time:     '',
      purpose:      '',
      attendees:    null
    };

    // If hall was pre-selected from query params, load its details
    if (c.form.hall_sys_id) {
      c.onHallChange();
    }
  };

  // ==================== HALL CHANGE ====================
  c.onHallChange = function() {
    if (!c.form.hall_sys_id) {
      c.data.hall = null;
      c.data.slots = [];
      return;
    }

    // Find hall from data
    c.data.hall = c.data.availableHalls.find(function(h) {
      return h.sys_id === c.form.hall_sys_id;
    });

    if (c.data.hall) {
      c.data.hall.amenitiesList = c.data.hall.amenities
        ? c.data.hall.amenities.split(',').map(function(a) { return a.trim(); }).filter(Boolean)
        : [];
    }

    // Reload slots if date already selected
    if (c.form.booking_date) {
      c.loadSlots();
    }
  };

  // ==================== DATE CHANGE ====================
  c.onDateChange = function() {
    c.form.start_time = '';
    c.form.end_time   = '';
    c.data.conflictWarning = false;
    if (c.form.hall_sys_id && c.form.booking_date) {
      c.loadSlots();
    }
  };

  // ==================== TIME CHANGE ====================
  c.onStartTimeChange = function() {
    c.checkConflict();
  };

  c.onEndTimeChange = function() {
    c.checkConflict();
  };

  // ==================== LOAD SLOTS (server call) ====================
  c.loadSlots = function() {
    c.server.get({
      action:      'getSlots',
      hall_sys_id: c.form.hall_sys_id,
      date:        c.form.booking_date
    }).then(function(response) {
      c.data.slots = response.data.slots || [];
    });
  };

  // ==================== CONFLICT CHECK ====================
  c.checkConflict = function() {
    if (!c.form.start_time || !c.form.end_time || !c.form.hall_sys_id || !c.form.booking_date) {
      c.data.conflictWarning = false;
      return;
    }

    if (c.form.start_time >= c.form.end_time) {
      c.data.conflictWarning = false;
      return;
    }

    c.server.get({
      action:      'checkConflict',
      hall_sys_id: c.form.hall_sys_id,
      date:        c.form.booking_date,
      start_time:  c.form.start_time,
      end_time:    c.form.end_time
    }).then(function(response) {
      c.data.conflictWarning = response.data.hasConflict || false;
    });
  };

  // ==================== SUBMIT BOOKING ====================
  c.submitBooking = function() {
    if (c.data.submitting || c.data.conflictWarning) return;

    c.data.submitting  = true;
    c.data.submitError = false;

    c.server.get({
      action:       'submitBooking',
      hall_sys_id:  c.form.hall_sys_id,
      booking_date: c.form.booking_date,
      start_time:   c.form.start_time,
      end_time:     c.form.end_time,
      purpose:      c.form.purpose,
      attendees:    c.form.attendees
    }).then(function(response) {
      c.data.submitting = false;
      if (response.data.success) {
        c.data.submitSuccess = true;
        c.data.bookingNumber = response.data.bookingNumber;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        c.data.submitError  = true;
        c.data.errorMessage = response.data.message || 'An unexpected error occurred.';
      }
    }).catch(function() {
      c.data.submitting   = false;
      c.data.submitError  = true;
      c.data.errorMessage = 'Network error. Please try again.';
    });
  };

  // ==================== HELPERS ====================
  c.getDuration = function() {
    if (!c.form.start_time || !c.form.end_time) return 0;
    var start = parseInt(c.form.start_time.split(':')[0], 10);
    var end   = parseInt(c.form.end_time.split(':')[0], 10);
    return Math.max(0, end - start);
  };

  c.getEstimatedCost = function() {
    if (!c.data.hall) return 0;
    return c.getDuration() * parseFloat(c.data.hall.hourly_rate || 0);
  };

  c.getHallTypeLabel = function(type) {
    return { 'indoor_court': 'Indoor Court', 'outdoor_ground': 'Outdoor Ground', 'swimming_pool': 'Swimming Pool', 'gymnasium': 'Gymnasium', 'multipurpose': 'Multipurpose' }[type] || type;
  };

  c.init();
}
