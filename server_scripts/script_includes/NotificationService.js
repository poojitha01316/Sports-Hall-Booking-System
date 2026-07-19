/**
 * ============================================================
 * SCRIPT INCLUDE: NotificationService
 * Application: x_snc_sphall
 * Access: Public
 * Description: Sends email notifications and logs them to the
 *              x_snc_sphall_notification audit table.
 * ============================================================
 */
var NotificationService = Class.create();

NotificationService.prototype = {
  initialize: function() {},

  // ==================== SEND NOTIFICATION ====================
  /**
   * Dispatches a notification based on type.
   * @param {Object} params - { type, booking_id, recipient, reason }
   */
  sendNotification: function(params) {
    try {
      var bookGr = new GlideRecord('x_snc_sphall_booking');
      if (!bookGr.get(params.booking_id)) {
        gs.warn('SPHALL NotificationService - Booking not found: ' + params.booking_id);
        return false;
      }

      var hallName     = bookGr.getDisplayValue('sports_hall');
      var bookingNum   = bookGr.getValue('number');
      var bookingDate  = bookGr.getValue('booking_date');
      var startTime    = bookGr.getValue('start_time');
      var endTime      = bookGr.getValue('end_time');
      var purpose      = bookGr.getValue('purpose');
      var recipientId  = params.recipient || bookGr.getValue('requested_by');

      // Get recipient email
      var userGr = new GlideRecord('sys_user');
      if (!userGr.get(recipientId)) { return false; }
      var recipientEmail = userGr.getValue('email');
      var recipientName  = userGr.getDisplayValue('name');

      var subject = '';
      var body    = '';
      var msgType = params.type;

      switch (msgType) {
        case 'booking_created':
          subject = '[Sports Hall] Booking Received – ' + bookingNum;
          body    = this._templateCreated(recipientName, bookingNum, hallName, bookingDate, startTime, endTime, purpose);
          break;

        case 'booking_approved':
          subject = '[Sports Hall] ✅ Booking Approved – ' + bookingNum;
          body    = this._templateApproved(recipientName, bookingNum, hallName, bookingDate, startTime, endTime);
          break;

        case 'booking_rejected':
          subject = '[Sports Hall] ❌ Booking Rejected – ' + bookingNum;
          body    = this._templateRejected(recipientName, bookingNum, hallName, bookingDate, params.reason || bookGr.getValue('rejection_reason'));
          break;

        case 'booking_cancelled':
          subject = '[Sports Hall] 🚫 Booking Cancelled – ' + bookingNum;
          body    = this._templateCancelled(recipientName, bookingNum, hallName, bookingDate, startTime, endTime);
          break;

        case 'booking_reminder':
          subject = '[Sports Hall] ⏰ Reminder: Booking Tomorrow – ' + bookingNum;
          body    = this._templateReminder(recipientName, bookingNum, hallName, bookingDate, startTime, endTime);
          break;

        case 'booking_reminder_10m':
          subject = '[Sports Hall] ⏰ Quick Reminder: Booking Starting Soon – ' + bookingNum;
          body    = this._templateReminder10m(recipientName, bookingNum, hallName, bookingDate, startTime, endTime);
          break;

        default:
          gs.warn('SPHALL NotificationService - Unknown type: ' + msgType);
          return false;
      }

      // Send the email via GlideEmailOutbound
      var email = new GlideEmailOutbound();
      email.setTo(recipientEmail);
      email.setSubject(subject);
      email.setBody(body);
      email.setFrom('sportsportal@' + gs.getProperty('glide.email.smtp.host', 'company.com'));
      email.send();

      // Log to notification audit table
      this._logNotification(recipientId, params.booking_id, body, msgType, recipientEmail, 'sent');

      gs.info('SPHALL NotificationService - Sent ' + msgType + ' to ' + recipientEmail);
      return true;

    } catch (e) {
      gs.error('SPHALL NotificationService.sendNotification - ' + e.message);
      this._logNotification(params.recipient, params.booking_id, 'Error: ' + e.message, params.type, '', 'failed');
      return false;
    }
  },

  // ==================== LOG NOTIFICATION ====================
  _logNotification: function(recipientId, bookingId, message, type, email, status) {
    try {
      var logGr = new GlideRecord('x_snc_sphall_notification');
      logGr.initialize();
      logGr.setValue('recipient',         recipientId);
      logGr.setValue('booking',           bookingId);
      logGr.setValue('message',           message ? message.substring(0, 1999) : '');
      logGr.setValue('notification_type', type);
      logGr.setValue('status',            status);
      logGr.setValue('sent_time',         new GlideDateTime().getValue());
      logGr.setValue('email_address',     email);
      logGr.insert();
    } catch (e) {
      gs.error('SPHALL NotificationService._logNotification - ' + e.message);
    }
  },

  // ==================== EMAIL TEMPLATES ====================
  _templateCreated: function(name, num, hall, date, start, end, purpose) {
    return this._wrapEmail('Booking Request Received', [
      '<p>Dear ' + name + ',</p>',
      '<p>Your booking request has been received and is <strong>pending manager approval</strong>.</p>',
      this._bookingDetailBox(num, hall, date, start, end, purpose),
      '<p>You will receive a notification once your booking has been reviewed.</p>',
      '<p>You can track your booking status in the <a href="?id=sphall_my_bookings" style="color:#1565C0">My Bookings</a> section.</p>'
    ].join(''));
  },

  _templateApproved: function(name, num, hall, date, start, end) {
    return this._wrapEmail('✅ Booking Approved!', [
      '<p>Dear ' + name + ',</p>',
      '<p>Great news! Your booking has been <strong style="color:#2E7D32">approved</strong>.</p>',
      this._bookingDetailBox(num, hall, date, start, end, ''),
      '<p>Please arrive 5 minutes before your booking start time. Enjoy your session!</p>',
      '<p>Need to cancel? You can do so from <a href="?id=sphall_my_bookings" style="color:#1565C0">My Bookings</a> up to 2 hours before the start time.</p>'
    ].join(''));
  },

  _templateRejected: function(name, num, hall, date, reason) {
    return this._wrapEmail('❌ Booking Rejected', [
      '<p>Dear ' + name + ',</p>',
      '<p>Unfortunately, your booking has been <strong style="color:#C62828">rejected</strong>.</p>',
      '<table style="background:#fff8f8;border:1px solid #ffcccc;border-radius:8px;padding:16px;margin:16px 0;width:100%;border-collapse:collapse">',
      '<tr><td><strong>Booking #:</strong></td><td>' + num + '</td></tr>',
      '<tr><td><strong>Hall:</strong></td><td>' + hall + '</td></tr>',
      '<tr><td><strong>Requested Date:</strong></td><td>' + date + '</td></tr>',
      '<tr><td><strong>Reason:</strong></td><td style="color:#C62828">' + (reason || 'Not specified') + '</td></tr>',
      '</table>',
      '<p>You are welcome to submit a new booking for an alternative date or time.</p>',
      '<a href="?id=sphall_booking" style="display:inline-block;background:#1565C0;color:white;padding:10px 24px;border-radius:999px;text-decoration:none;font-weight:600">Book Again</a>'
    ].join(''));
  },

  _templateCancelled: function(name, num, hall, date, start, end) {
    return this._wrapEmail('🚫 Booking Cancelled', [
      '<p>Dear ' + name + ',</p>',
      '<p>Your booking has been <strong>cancelled</strong> as requested.</p>',
      this._bookingDetailBox(num, hall, date, start, end, ''),
      '<p>If you need to make a new booking, <a href="?id=sphall_booking" style="color:#1565C0">click here</a>.</p>'
    ].join(''));
  },

  _templateReminder: function(name, num, hall, date, start, end) {
    return this._wrapEmail('⏰ Booking Reminder', [
      '<p>Dear ' + name + ',</p>',
      '<p>This is a friendly reminder that you have a sports hall booking <strong>tomorrow</strong>.</p>',
      this._bookingDetailBox(num, hall, date, start, end, ''),
      '<p>Please remember to bring appropriate sports equipment and arrive on time.</p>',
      '<p>If you need to cancel, do so at least 2 hours before the start time via <a href="?id=sphall_my_bookings" style="color:#1565C0">My Bookings</a>.</p>'
    ].join(''));
  },

  _templateReminder10m: function(name, num, hall, date, start, end) {
    return this._wrapEmail('⏰ Booking Starting Soon!', [
      '<p>Dear ' + name + ',</p>',
      '<p>This is a quick reminder that your sports hall booking starts in <strong>10 minutes</strong>.</p>',
      this._bookingDetailBox(num, hall, date, start, end, ''),
      '<p>Please ensure you are ready and arrive at the facility on time. Enjoy your session!</p>'
    ].join(''));
  },

  _bookingDetailBox: function(num, hall, date, start, end, purpose) {
    var html = '<table style="background:#f0f4ff;border:1px solid #c7d7f5;border-radius:8px;padding:16px;margin:16px 0;width:100%;border-collapse:collapse">';
    html += '<tr><td style="padding:6px 12px"><strong>Booking #:</strong></td><td style="padding:6px 12px">' + num + '</td></tr>';
    html += '<tr><td style="padding:6px 12px"><strong>Hall:</strong></td><td style="padding:6px 12px">' + hall + '</td></tr>';
    html += '<tr><td style="padding:6px 12px"><strong>Date:</strong></td><td style="padding:6px 12px">' + date + '</td></tr>';
    html += '<tr><td style="padding:6px 12px"><strong>Time:</strong></td><td style="padding:6px 12px">' + start + ' – ' + end + '</td></tr>';
    if (purpose) {
      html += '<tr><td style="padding:6px 12px"><strong>Purpose:</strong></td><td style="padding:6px 12px">' + purpose + '</td></tr>';
    }
    html += '</table>';
    return html;
  },

  _wrapEmail: function(title, content) {
    return '<!DOCTYPE html><html><head><meta charset="UTF-8"/></head><body style="font-family:Inter,Arial,sans-serif;background:#F4F6FB;margin:0;padding:0">' +
      '<div style="max-width:600px;margin:32px auto;background:white;border-radius:16px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.1)">' +
      '<div style="background:linear-gradient(135deg,#1565C0,#00ACC1);padding:32px;text-align:center">' +
      '<h1 style="color:white;margin:0;font-size:1.5rem">🏟️ Sports Hall Booking System</h1>' +
      '</div>' +
      '<div style="padding:32px">' +
      '<h2 style="color:#0D1B2A;margin-top:0">' + title + '</h2>' +
      content +
      '</div>' +
      '<div style="background:#F4F6FB;padding:20px;text-align:center;font-size:0.75rem;color:#8A9BB5">' +
      'This is an automated message. Please do not reply directly to this email.' +
      '</div></div></body></html>';
  },

  type: 'NotificationService'
};
