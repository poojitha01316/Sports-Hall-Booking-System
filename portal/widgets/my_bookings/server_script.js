/**
 * ============================================================
 * WIDGET: My Bookings — Server Script
 * Widget ID: sphall_my_bookings
 * ============================================================
 */
(function() {
  'use strict';

  var action = input ? input.action : null;

  // ==================== CANCEL BOOKING ====================
  if (action === 'cancelBooking') {
    try {
      var manager = new x_snc_sphall.BookingManager();
      var result  = manager.cancelBooking(input.booking_id, input.cancel_reason, gs.getUserID());
      data.success = result.success;
      data.message = result.message;
    } catch (e) {
      data.success = false;
      data.message = 'Error: ' + e.message;
      gs.error('SPHALL MyBookings - cancelBooking: ' + e.message);
    }
    return;
  }

  // ==================== INITIAL PAGE LOAD ====================
  data.bookings = [];
  data.loading  = false;

  try {
    var currentUser = gs.getUserID();

    var bookGr = new GlideRecord('x_snc_sphall_booking');
    bookGr.addQuery('requested_by', currentUser);
    bookGr.orderByDesc('requested_on');
    bookGr.query();

    while (bookGr.next()) {
      var hallType = '';
      try {
        var hallGr = new GlideRecord('x_snc_sphall_hall');
        if (hallGr.get(bookGr.getValue('sports_hall'))) {
          hallType = hallGr.getValue('hall_type');
        }
      } catch(ignore) {}

      data.bookings.push({
        sys_id:           bookGr.getUniqueValue(),
        number:           bookGr.getValue('number'),
        sports_hall_name: bookGr.getDisplayValue('sports_hall'),
        sports_hall_id:   bookGr.getValue('sports_hall'),
        hall_type:        hallType,
        booking_date:     bookGr.getValue('booking_date'),
        start_time:       bookGr.getValue('start_time'),
        end_time:         bookGr.getValue('end_time'),
        purpose:          bookGr.getValue('purpose'),
        attendees:        bookGr.getValue('attendees'),
        status:           bookGr.getValue('status'),
        requested_on:     bookGr.getValue('requested_on'),
        rejection_reason: bookGr.getValue('rejection_reason'),
        approved_by:      bookGr.getDisplayValue('approved_by')
      });
    }
  } catch (e) {
    gs.error('SPHALL MyBookings - load error: ' + e.message);
  }

})();
