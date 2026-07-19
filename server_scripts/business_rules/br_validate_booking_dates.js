/**
 * ============================================================
 * BUSINESS RULE: Validate Booking Dates
 * Table:  x_snc_sphall_booking
 * When:   Before Insert, Before Update
 * Order:  150
 * Description: Validates:
 *   1. Booking date is not in the past
 *   2. End time is after start time
 *   3. Booking is not more than 90 days ahead
 *   4. Minimum booking duration is 1 hour
 * ============================================================
 */
(function executeRule(current, previous) {
  'use strict';

  try {
    var bookingDate = current.booking_date.toString();
    var startTime   = current.start_time.toString();
    var endTime     = current.end_time.toString();

    // ---- 1. Date not in the past ----
    var bd = new GlideDate();
    bd.setValue(bookingDate);
    var today = new GlideDate();
    if (bd.compareTo(today) < 0) {
      current.setAbortAction(true);
      gs.addErrorMessage('Booking date cannot be in the past. Please select today or a future date.');
      return;
    }

    // ---- 2. Not more than 90 days ahead ----
    var maxDate = new GlideDate();
    maxDate.addDays(90);
    if (bd.compareTo(maxDate) > 0) {
      current.setAbortAction(true);
      gs.addErrorMessage('Bookings cannot be made more than 90 days in advance.');
      return;
    }

    // ---- 3. End time after start time ----
    if (endTime <= startTime) {
      current.setAbortAction(true);
      gs.addErrorMessage('End time must be after start time.');
      return;
    }

    // ---- 4. Minimum 1 hour duration ----
    var startH = parseInt(startTime.split(':')[0], 10);
    var endH   = parseInt(endTime.split(':')[0], 10);
    if ((endH - startH) < 1) {
      current.setAbortAction(true);
      gs.addErrorMessage('Minimum booking duration is 1 hour.');
      return;
    }

    // ---- 5. Hall must be active ----
    var hallGr = new GlideRecord('x_snc_sphall_hall');
    if (hallGr.get(current.sports_hall.toString())) {
      if (hallGr.getValue('status') !== 'active') {
        current.setAbortAction(true);
        gs.addErrorMessage('The selected sports hall is not currently available (status: ' + hallGr.getValue('status') + ').');
        return;
      }
    }

    gs.info('SPHALL BR ValidateDates - Validation passed for booking on ' + bookingDate);

  } catch (e) {
    gs.error('SPHALL BR ValidateDates - ' + e.message);
  }

})(current, previous);
