/**
 * ============================================================
 * BUSINESS RULE: Update Hall Availability on Status Change
 * Table:  x_snc_sphall_booking
 * When:   After Update
 * Order:  300
 * Condition: status changed
 * Description: Releases time slots when a booking is rejected
 *              or cancelled so they become available again.
 * ============================================================
 */
(function executeRule(current, previous) {
  'use strict';

  var newStatus  = current.status.toString();
  var prevStatus = previous.status.toString();

  // Only act when status transitions to rejected or cancelled
  if (newStatus === prevStatus) { return; }

  var releaseStatuses = ['rejected', 'cancelled'];
  if (releaseStatuses.indexOf(newStatus) === -1) { return; }

  try {
    var checker = new x_snc_sphall.SlotAvailabilityChecker();
    checker.releaseSlot(
      current.sports_hall.toString(),
      current.booking_date.toString(),
      current.start_time.toString(),
      current.end_time.toString()
    );
    gs.info('SPHALL BR HallAvailability - Released slot for booking: ' + current.number +
            ' (status changed from ' + prevStatus + ' to ' + newStatus + ')');
  } catch (e) {
    gs.error('SPHALL BR HallAvailability - ' + e.message);
  }

})(current, previous);
