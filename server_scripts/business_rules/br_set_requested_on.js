/**
 * ============================================================
 * BUSINESS RULE: Set Requested On Date
 * Table:  x_snc_sphall_booking
 * When:   Before Insert
 * Order:  50
 * Description: Sets the requested_on timestamp automatically
 *              and defaults reminder_sent to false.
 * ============================================================
 */
(function executeRule(current, previous) {
  'use strict';

  // Set timestamp if not already set
  if (!current.requested_on || current.requested_on.toString() === '') {
    current.requested_on = new GlideDateTime().getValue();
  }

  // Default reminder_sent and reminder_10m_sent to false
  if (current.reminder_sent.toString() === '') {
    current.reminder_sent = false;
  }
  if (current.reminder_10m_sent.toString() === '') {
    current.reminder_10m_sent = false;
  }

})(current, previous);
