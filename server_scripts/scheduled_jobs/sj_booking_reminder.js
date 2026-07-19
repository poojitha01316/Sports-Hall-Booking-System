/**
 * ============================================================
 * SCHEDULED JOB: 24-Hour Booking Reminder
 * Application: x_snc_sphall
 * Schedule: Daily at 08:00 AM
 * Description: Sends reminder emails to users with approved
 *              bookings scheduled for the next day.
 * ============================================================
 */
(function() {
  'use strict';

  gs.info('SPHALL ScheduledJob BookingReminder - Starting at ' + new GlideDateTime().getDisplayValue());

  var sent     = 0;
  var errors   = 0;
  var notifier = new x_snc_sphall.NotificationService();

  // Calculate tomorrow's date
  var tomorrow = new GlideDate();
  tomorrow.addDays(1);
  var tomorrowStr = tomorrow.getValue();

  // Find all approved bookings for tomorrow where reminder not yet sent
  var bookGr = new GlideRecord('x_snc_sphall_booking');
  bookGr.addQuery('booking_date', tomorrowStr);
  bookGr.addQuery('status', 'approved');
  bookGr.addQuery('reminder_sent', false);
  bookGr.query();

  while (bookGr.next()) {
    try {
      var success = notifier.sendNotification({
        type:       'booking_reminder',
        booking_id: bookGr.getUniqueValue(),
        recipient:  bookGr.getValue('requested_by')
      });

      if (success) {
        bookGr.setValue('reminder_sent', true);
        bookGr.update();
        sent++;
      } else {
        errors++;
      }
    } catch (e) {
      gs.error('SPHALL BookingReminder - Failed for booking ' + bookGr.getValue('number') + ': ' + e.message);
      errors++;
    }
  }

  gs.info('SPHALL ScheduledJob BookingReminder - Completed. Sent: ' + sent + ', Errors: ' + errors);

})();
