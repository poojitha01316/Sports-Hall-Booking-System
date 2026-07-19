/**
 * ============================================================
 * BUSINESS RULE: Mark Completed Bookings
 * Table:  x_snc_sphall_booking
 * When:   Async (runs in background)
 * Order:  400
 * Condition: status == 'approved'
 * Description: Marks approved bookings as 'completed' after
 *              their end time has passed. Runs on display/save.
 * ============================================================
 * NOTE: This rule runs on the async queue. Alternatively,
 *       use a Scheduled Job for better reliability.
 * ============================================================
 */
(function executeRule(current, previous) {
  'use strict';

  if (current.status.toString() !== 'approved') { return; }

  try {
    var bookingDateStr = current.booking_date.toString();
    var endTimeStr     = current.end_time.toString();

    // Build a GlideDateTime for the booking end
    var bookingEnd = new GlideDateTime();
    bookingEnd.setDisplayValue(bookingDateStr + ' ' + endTimeStr);

    var now = new GlideDateTime();

    if (now.compareTo(bookingEnd) > 0) {
      // Booking has ended — mark as completed
      var gr = new GlideRecord('x_snc_sphall_booking');
      if (gr.get(current.sys_id.toString())) {
        gr.setValue('status', 'completed');
        gr.update();
        gs.info('SPHALL BR PastDate - Marked completed: ' + current.number);
      }
    }
  } catch (e) {
    gs.error('SPHALL BR PastDate - ' + e.message);
  }

})(current, previous);
