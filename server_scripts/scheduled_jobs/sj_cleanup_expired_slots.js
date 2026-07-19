/**
 * ============================================================
 * SCHEDULED JOB: Cleanup Expired Slots & Mark Completed
 * Application: x_snc_sphall
 * Schedule: Daily at 01:00 AM
 * Description:
 *   1. Marks approved bookings as 'completed' after end time
 *   2. Removes expired/past-dated booked time slots (> 30 days)
 *   3. Generates time slots for the next 30 days for all halls
 * ============================================================
 */
(function() {
  'use strict';

  gs.info('SPHALL ScheduledJob Cleanup - Starting at ' + new GlideDateTime().getDisplayValue());

  var now       = new GlideDateTime();
  var today     = new GlideDate();
  var totalDone = 0;

  // ==================== 1. MARK COMPLETED ====================
  var approvedGr = new GlideRecord('x_snc_sphall_booking');
  approvedGr.addQuery('status', 'approved');
  approvedGr.addQuery('booking_date', '<', today.getValue()); // Past dates
  approvedGr.query();

  var completed = 0;
  while (approvedGr.next()) {
    approvedGr.setValue('status', 'completed');
    approvedGr.update();
    completed++;
  }
  gs.info('SPHALL Cleanup - Marked completed: ' + completed);

  // ==================== 2. CLEANUP OLD SLOTS ====================
  var cutoff = new GlideDate();
  cutoff.addDays(-31); // Remove slots older than 31 days

  var oldSlotGr = new GlideRecord('x_snc_sphall_time_slot');
  oldSlotGr.addQuery('slot_date', '<', cutoff.getValue());
  oldSlotGr.deleteMultiple();
  gs.info('SPHALL Cleanup - Deleted old slots before ' + cutoff.getValue());

  // ==================== 3. GENERATE FUTURE SLOTS ====================
  var checker = new x_snc_sphall.SlotAvailabilityChecker();

  var hallGr = new GlideRecord('x_snc_sphall_hall');
  hallGr.addQuery('status', 'active');
  hallGr.query();

  var hallsProcessed = 0;
  while (hallGr.next()) {
    try {
      var count = checker.generateSlotsForHall(hallGr.getUniqueValue(), 30);
      totalDone += count;
      hallsProcessed++;
    } catch (e) {
      gs.error('SPHALL Cleanup - generateSlots for hall ' + hallGr.getDisplayValue('hall_name') + ': ' + e.message);
    }
  }

  gs.info('SPHALL ScheduledJob Cleanup - Completed. Halls processed: ' + hallsProcessed +
          ', Slots generated: ' + totalDone + ', Bookings completed: ' + completed);

})();
