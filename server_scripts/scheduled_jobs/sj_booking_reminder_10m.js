/**
 * ============================================================
 * SCHEDULED JOB: 10-Minute Booking Reminder
 * Application: x_snc_sphall
 * Schedule: Periodically (Every 1 minute)
 * Description: Sends reminder emails to users with approved
 *              bookings starting in the next 10 minutes.
 * ============================================================
 */
(function() {
  'use strict';

  gs.info('SPHALL ScheduledJob BookingReminder10m - Starting at ' + new GlideDateTime().getDisplayValue());

  var sent     = 0;
  var errors   = 0;
  var notifier = new x_snc_sphall.NotificationService();
  var now      = new GlideDateTime();

  // Find all approved bookings where 10-minute reminder not yet sent
  var bookGr = new GlideRecord('x_snc_sphall_booking');
  bookGr.addQuery('status', 'approved');
  bookGr.addQuery('reminder_10m_sent', false);
  bookGr.query();

  while (bookGr.next()) {
    try {
      var bookingDate = bookGr.getValue('booking_date');
      var startTime   = bookGr.getValue('start_time');
      var bookingStart = new GlideDateTime();
      bookingStart.setDisplayValue(bookingDate + ' ' + startTime);

      // Difference in seconds: bookingStart - now
      var diffSeconds = gs.dateDiff(now.getDisplayValue(), bookingStart.getDisplayValue(), true);

      // If the booking starts in the next 10 minutes (600 seconds) and has not started yet
      if (diffSeconds > 0 && diffSeconds <= 600) {
        var success = notifier.sendNotification({
          type:       'booking_reminder_10m',
          booking_id: bookGr.getUniqueValue(),
          recipient:  bookGr.getValue('requested_by')
        });

        if (success) {
          bookGr.setValue('reminder_10m_sent', true);
          bookGr.update();
          sent++;
        } else {
          errors++;
        }
      } else if (diffSeconds < 0) {
        // If the booking has already started in the past, mark it sent so we don't scan it again
        bookGr.setValue('reminder_10m_sent', true);
        bookGr.update();
      }
    } catch (e) {
      gs.error('SPHALL BookingReminder10m - Failed for booking ' + bookGr.getValue('number') + ': ' + e.message);
      errors++;
    }
  }

  gs.info('SPHALL ScheduledJob BookingReminder10m - Completed. Sent: ' + sent + ', Errors: ' + errors);

})();
