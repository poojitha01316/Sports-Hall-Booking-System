/**
 * ============================================================
 * CLIENT SCRIPT: Real-time Slot Availability Check
 * Table:  x_snc_sphall_booking
 * Type:   onChange (start_time, end_time, sports_hall)
 * Description: Makes a GlideAjax call to check for slot
 *              conflicts and shows a real-time warning.
 * ============================================================
 */
function onChange(control, oldValue, newValue, isLoading) {
  'use strict';

  if (isLoading) { return; }

  var hallId      = g_form.getValue('sports_hall');
  var bookingDate = g_form.getValue('booking_date');
  var startTime   = g_form.getValue('start_time');
  var endTime     = g_form.getValue('end_time');

  // Only check if all 4 values are set
  if (!hallId || !bookingDate || !startTime || !endTime) { return; }
  if (endTime <= startTime) { return; }

  g_form.clearMessages();
  g_form.addInfoMessage('⏳ Checking availability...');

  // GlideAjax call to check conflict
  var ga = new GlideAjax('x_snc_sphall.SlotAvailabilityChecker');
  ga.addParam('sysparm_name',         'checkConflictAjax');
  ga.addParam('sysparm_hall_id',      hallId);
  ga.addParam('sysparm_date',         bookingDate);
  ga.addParam('sysparm_start_time',   startTime);
  ga.addParam('sysparm_end_time',     endTime);
  ga.getXMLAnswer(function(answer) {
    g_form.clearMessages();
    if (answer === 'true') {
      g_form.addErrorMessage('⚠️ This time slot is already booked. Please choose a different time or date.');
    } else {
      g_form.addInfoMessage('✅ This time slot is available! You can proceed with your booking.');
    }
  });
}
