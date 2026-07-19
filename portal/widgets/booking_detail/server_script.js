/**
 * ============================================================
 * WIDGET: Booking Detail — Server Script
 * Widget ID: sphall_booking_detail
 * ============================================================
 */
(function() {
  'use strict';

  var userId = gs.getUserID();
  data.booking = null;
  data.hall    = null;

  var action    = input ? input.action    : null;
  var bookingSysId = input ? input.sys_id : $sp.getParameter('bookingId');

  // Resolve by bookingId param (could be booking number OR sys_id)
  var bookGr = new GlideRecord('x_snc_sphall_booking');
  if (!action && !bookGr.get(bookingSysId)) {
    // Try by number field
    bookGr.addQuery('number', bookingSysId);
    bookGr.query();
    if (!bookGr.next()) { return; }
  }

  // ACL check: user can only see own bookings unless admin/manager
  var isManagerOrAdmin = gs.hasRole('x_snc_sphall_admin') || gs.hasRole('x_snc_sphall_manager');
  data.isManagerOrAdmin = isManagerOrAdmin;
  data.isAdmin          = gs.hasRole('x_snc_sphall_admin');

  if (!action && bookGr.getValue('requested_by') !== userId && !isManagerOrAdmin) {
    return; // Access denied — no data returned
  }

  // ==================== APPROVE ====================
  if (action === 'approveBooking') {
    try {
      var manager = new x_snc_sphall.BookingManager();
      var res = manager.approveBooking(input.sys_id, userId);
      data.success      = res.success;
      data.message      = res.message;
      data.approver     = gs.getUserDisplayName();
      data.approval_date = new GlideDateTime().getDisplayValue();
    } catch (e) {
      data.success = false; data.message = e.message;
    }
    return;
  }

  // ==================== REJECT ====================
  if (action === 'rejectBooking') {
    try {
      var manager2 = new x_snc_sphall.BookingManager();
      var res2 = manager2.rejectBooking(input.sys_id, input.reason, userId);
      data.success = res2.success;
      data.message = res2.message;
    } catch (e) {
      data.success = false; data.message = e.message;
    }
    return;
  }

  // ==================== CANCEL ====================
  if (action === 'cancelBooking') {
    try {
      var manager3 = new x_snc_sphall.BookingManager();
      var res3 = manager3.cancelBooking(input.sys_id, input.reason, userId);
      data.success = res3.success;
      data.message = res3.message;
    } catch (e) {
      data.success = false; data.message = e.message;
    }
    return;
  }

  // ==================== LOAD BOOKING ====================
  try {
    // Check 2-hour cancellation window
    var now  = new GlideDateTime();
    var bookingDateStr = bookGr.getValue('booking_date');
    var startTimeStr   = bookGr.getValue('start_time');

    var bookingStart = new GlideDateTime();
    bookingStart.setDisplayValue(bookingDateStr + ' ' + startTimeStr);

    var diffMs = GlideDateTime.subtract(now, bookingStart).getNumericValue();
    var canCancel = (bookGr.getValue('status') === 'pending' || bookGr.getValue('status') === 'approved') &&
                   (bookingStart.getNumericValue() - now.getNumericValue()) > (2 * 3600 * 1000);

    data.booking = {
      sys_id:             bookGr.getUniqueValue(),
      number:             bookGr.getValue('number'),
      status:             bookGr.getValue('status'),
      hall_sys_id:        bookGr.getValue('sports_hall'),
      hall_name:          bookGr.getDisplayValue('sports_hall'),
      booking_date:       bookGr.getValue('booking_date'),
      start_time:         bookGr.getValue('start_time'),
      end_time:           bookGr.getValue('end_time'),
      purpose:            bookGr.getValue('purpose'),
      attendees:          bookGr.getValue('attendees'),
      location:           bookGr.getElement('sports_hall').location.getValue(),
      hourly_rate:        bookGr.getElement('sports_hall').hourly_rate.getValue(),
      requested_by:       bookGr.getValue('requested_by'),
      requested_by_name:  bookGr.getDisplayValue('requested_by'),
      requested_on:       bookGr.getValue('requested_on'),
      approved_by:        bookGr.getValue('approved_by'),
      approved_by_name:   bookGr.getDisplayValue('approved_by'),
      approval_date:      bookGr.getValue('approval_date'),
      rejection_reason:   bookGr.getValue('rejection_reason'),
      cancellation_reason:bookGr.getValue('cancellation_reason'),
      canCancel:          canCancel
    };
  } catch (e) {
    gs.error('SPHALL BookingDetail - load: ' + e.message);
    return;
  }

  // ==================== LOAD HALL ==================== 
  try {
    var hallGr = new GlideRecord('x_snc_sphall_hall');
    if (hallGr.get(data.booking.hall_sys_id)) {
      data.hall = {
        image_url: hallGr.getValue('image_url') || '',
        capacity:  parseInt(hallGr.getValue('capacity'), 10) || 0
      };
    }
  } catch (e) {
    gs.error('SPHALL BookingDetail - hall: ' + e.message);
  }

})();
