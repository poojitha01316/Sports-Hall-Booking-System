/**
 * ============================================================
 * WIDGET: Notification History (sphall_notification_history)
 * Page: sphall_notifications
 * Description: Shows the current user's notification history
 *              with filters and read/unread indicators.
 * ============================================================
 */
(function() {
  'use strict';

  var userId = gs.getUserID();

  data.notifications = [];

  try {
    var notifGr = new GlideRecord('x_snc_sphall_notification');
    notifGr.addQuery('recipient', userId);
    notifGr.orderByDesc('sent_time');
    notifGr.setLimit(50);
    notifGr.query();

    while (notifGr.next()) {
      data.notifications.push({
        sys_id:    notifGr.getUniqueValue(),
        type:      notifGr.getValue('notification_type'),
        status:    notifGr.getValue('status'),
        sent_time: notifGr.getValue('sent_time'),
        booking_number: notifGr.getDisplayValue('booking') || ''
      });
    }
  } catch (e) {
    gs.error('SPHALL NotifHistory - ' + e.message);
  }

})();
