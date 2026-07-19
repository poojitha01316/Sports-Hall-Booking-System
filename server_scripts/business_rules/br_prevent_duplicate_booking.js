/**
 * ============================================================
 * BUSINESS RULE: Prevent Duplicate / Overlapping Booking
 * Table:  x_snc_sphall_booking
 * When:   Before Insert, Before Update
 * Order:  200
 * Condition: status IN ('pending', 'approved')
 * Description: Blocks any booking that would overlap with an
 *              existing pending/approved booking for the same
 *              hall on the same date.
 * ============================================================
 */
(function executeRule(current, previous) {
  'use strict';

  // Skip check for non-active statuses
  var activeStatuses = ['pending', 'approved'];
  if (activeStatuses.indexOf(current.status.toString()) === -1) { return; }

  try {
    var checker = new x_snc_sphall.SlotAvailabilityChecker();
    var hallId   = current.sports_hall.toString();
    var date     = current.booking_date.toString();
    var startT   = current.start_time.toString();
    var endT     = current.end_time.toString();

    // On update, exclude the current record from the conflict check
    var conflictGr = new GlideRecord('x_snc_sphall_booking');
    conflictGr.addQuery('sports_hall',  hallId);
    conflictGr.addQuery('booking_date', date);
    conflictGr.addQuery('status',       'IN', 'pending,approved');
    conflictGr.addQuery('start_time',   '<',  endT);
    conflictGr.addQuery('end_time',     '>',  startT);
    if (current.operation() === 'update') {
      conflictGr.addQuery('sys_id', '!=', current.sys_id.toString());
    }
    conflictGr.query();

    if (conflictGr.hasNext()) {
      conflictGr.next();
      var msg = 'Booking conflict detected. The time slot ' + startT + ' – ' + endT +
                ' on ' + date + ' overlaps with booking ' + conflictGr.getValue('number') + '.';
      current.setAbortAction(true);
      gs.addErrorMessage(msg);
      gs.warn('SPHALL BR DuplicateCheck - ' + msg);
    }
  } catch (e) {
    gs.error('SPHALL BR DuplicateCheck - ' + e.message);
  }

})(current, previous);
