/**
 * ============================================================
 * BUSINESS RULE: Auto Generate Booking Number
 * Table:  x_snc_sphall_booking
 * When:   Before Insert
 * Order:  100
 * Description: Auto-generates a unique booking number in the
 *              format SHB1000, SHB1001, SHB1002 etc.
 * ============================================================
 */
(function executeRule(current, previous) {
  'use strict';

  // Only generate if number not already set
  if (!current.number || current.number.toString() === '') {
    try {
      var utils = new x_snc_sphall.SportsHallUtils();
      current.number = utils.generateBookingNumber();
      gs.info('SPHALL BR AutoNumber - Assigned: ' + current.number);
    } catch (e) {
      gs.error('SPHALL BR AutoNumber - Error: ' + e.message);
      // Fallback: use timestamp-based number
      current.number = 'SHB' + new Date().getTime().toString().slice(-6);
    }
  }

})(current, previous);
