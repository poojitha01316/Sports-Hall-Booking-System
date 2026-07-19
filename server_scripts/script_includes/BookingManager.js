/**
 * ============================================================
 * SCRIPT INCLUDE: BookingManager
 * Application: x_snc_sphall
 * Access: Public
 * Description: Core business logic for creating, approving,
 *              rejecting, and cancelling bookings.
 * ============================================================
 */
var BookingManager = Class.create();

BookingManager.prototype = {
  initialize: function() {
    this._checker = new x_snc_sphall.SlotAvailabilityChecker();
    this._notifier = new x_snc_sphall.NotificationService();
    this._utils    = new x_snc_sphall.SportsHallUtils();
  },

  // ==================== CREATE BOOKING ====================
  /**
   * Creates a new booking after running all validations.
   * @param {Object} params - { hall_sys_id, booking_date, start_time, end_time, purpose, attendees, requested_by }
   * @returns {Object} { success, bookingNumber, message }
   */
  createBooking: function(params) {
    try {
      // Validate required fields
      var validation = this._validateBookingParams(params);
      if (!validation.valid) {
        return { success: false, message: validation.message };
      }

      // Check hall exists and is active
      var hallGr = new GlideRecord('x_snc_sphall_hall');
      if (!hallGr.get(params.hall_sys_id)) {
        return { success: false, message: 'Sports hall not found.' };
      }
      if (hallGr.getValue('status') !== 'active') {
        return { success: false, message: 'This sports hall is not available for booking (status: ' + hallGr.getValue('status') + ').' };
      }

      // Validate capacity
      if (params.attendees && parseInt(params.attendees) > parseInt(hallGr.getValue('capacity'))) {
        return { success: false, message: 'Number of attendees (' + params.attendees + ') exceeds hall capacity (' + hallGr.getValue('capacity') + ').' };
      }

      // Check for overlapping bookings
      if (this._checker.hasConflict(params.hall_sys_id, params.booking_date, params.start_time, params.end_time)) {
        return { success: false, message: 'This time slot overlaps with an existing booking. Please choose a different time.' };
      }

      // Create the booking record
      var bookGr = new GlideRecord('x_snc_sphall_booking');
      bookGr.initialize();
      bookGr.setValue('sports_hall',   params.hall_sys_id);
      bookGr.setValue('requested_by',  params.requested_by || gs.getUserID());
      bookGr.setValue('booking_date',  params.booking_date);
      bookGr.setValue('start_time',    params.start_time);
      bookGr.setValue('end_time',      params.end_time);
      bookGr.setValue('purpose',       params.purpose);
      bookGr.setValue('attendees',     params.attendees || '');
      bookGr.setValue('status',        'pending');
      bookGr.setValue('requested_on',  new GlideDateTime().getValue());
      bookGr.setValue('reminder_sent', false);
      bookGr.setValue('reminder_10m_sent', false);

      var newSysId = bookGr.insert();
      if (!newSysId) {
        return { success: false, message: 'Failed to create booking record. Please try again.' };
      }

      // Reload to get auto-generated number
      bookGr.get(newSysId);
      var bookingNumber = bookGr.getValue('number');

      // Send confirmation notification to requester
      this._notifier.sendNotification({
        type:       'booking_created',
        booking_id: newSysId,
        recipient:  bookGr.getValue('requested_by')
      });

      // Update time slot availability
      this._checker.markSlotBooked(params.hall_sys_id, params.booking_date, params.start_time, params.end_time, newSysId);

      gs.info('SPHALL BookingManager - Created booking: ' + bookingNumber + ' for user: ' + gs.getUserName());
      return { success: true, bookingNumber: bookingNumber, message: 'Booking submitted successfully.' };

    } catch (e) {
      gs.error('SPHALL BookingManager.createBooking - ' + e.message);
      return { success: false, message: 'Unexpected error: ' + e.message };
    }
  },

  // ==================== APPROVE BOOKING ====================
  /**
   * Approves a pending booking.
   * @param {String} bookingId - sys_id of the booking to approve
   * @param {String} approverId - sys_id of the approving manager
   * @returns {Object} { success, message }
   */
  approveBooking: function(bookingId, approverId) {
    try {
      if (!gs.hasRole('x_snc_sphall_admin') && !gs.hasRole('x_snc_sphall_manager')) {
        return { success: false, message: 'Insufficient permissions to approve bookings.' };
      }

      var bookGr = new GlideRecord('x_snc_sphall_booking');
      if (!bookGr.get(bookingId)) {
        return { success: false, message: 'Booking not found.' };
      }
      if (bookGr.getValue('status') !== 'pending') {
        return { success: false, message: 'Only pending bookings can be approved.' };
      }

      bookGr.setValue('status',        'approved');
      bookGr.setValue('approved_by',   approverId || gs.getUserID());
      bookGr.setValue('approval_date', new GlideDateTime().getValue());
      bookGr.update();

      this._notifier.sendNotification({
        type:       'booking_approved',
        booking_id: bookingId,
        recipient:  bookGr.getValue('requested_by')
      });

      gs.info('SPHALL BookingManager - Approved: ' + bookGr.getValue('number'));
      return { success: true, message: 'Booking approved successfully.' };

    } catch (e) {
      gs.error('SPHALL BookingManager.approveBooking - ' + e.message);
      return { success: false, message: 'Error: ' + e.message };
    }
  },

  // ==================== REJECT BOOKING ====================
  /**
   * Rejects a pending booking with a reason.
   */
  rejectBooking: function(bookingId, reason, rejectorId) {
    try {
      if (!gs.hasRole('x_snc_sphall_admin') && !gs.hasRole('x_snc_sphall_manager')) {
        return { success: false, message: 'Insufficient permissions to reject bookings.' };
      }

      var bookGr = new GlideRecord('x_snc_sphall_booking');
      if (!bookGr.get(bookingId)) {
        return { success: false, message: 'Booking not found.' };
      }
      if (bookGr.getValue('status') !== 'pending') {
        return { success: false, message: 'Only pending bookings can be rejected.' };
      }

      bookGr.setValue('status',            'rejected');
      bookGr.setValue('approved_by',       rejectorId || gs.getUserID());
      bookGr.setValue('approval_date',     new GlideDateTime().getValue());
      bookGr.setValue('rejection_reason',  reason || '');
      bookGr.update();

      // Release the time slot
      this._checker.releaseSlot(bookGr.getValue('sports_hall'), bookGr.getValue('booking_date'),
                                 bookGr.getValue('start_time'),  bookGr.getValue('end_time'));

      this._notifier.sendNotification({
        type:       'booking_rejected',
        booking_id: bookingId,
        recipient:  bookGr.getValue('requested_by'),
        reason:     reason
      });

      gs.info('SPHALL BookingManager - Rejected: ' + bookGr.getValue('number'));
      return { success: true, message: 'Booking rejected.' };

    } catch (e) {
      gs.error('SPHALL BookingManager.rejectBooking - ' + e.message);
      return { success: false, message: 'Error: ' + e.message };
    }
  },

  // ==================== CANCEL BOOKING ====================
  /**
   * User-initiated cancellation. Enforces 2-hour window rule.
   */
  cancelBooking: function(bookingId, reason, userId) {
    try {
      var bookGr = new GlideRecord('x_snc_sphall_booking');
      if (!bookGr.get(bookingId)) {
        return { success: false, message: 'Booking not found.' };
      }

      // Security: only the requester or admin can cancel
      var requestedBy = bookGr.getValue('requested_by');
      if (requestedBy !== userId && !gs.hasRole('x_snc_sphall_admin')) {
        return { success: false, message: 'You can only cancel your own bookings.' };
      }

      var status = bookGr.getValue('status');
      if (status !== 'pending' && status !== 'approved') {
        return { success: false, message: 'Only pending or approved bookings can be cancelled.' };
      }

      // Enforce 2-hour cancellation window
      var bookingDate = bookGr.getValue('booking_date');
      var startTime   = bookGr.getValue('start_time');
      var bookingStart = new GlideDateTime();
      bookingStart.setDisplayValue(bookingDate + ' ' + startTime);
      var now = new GlideDateTime();
      var diffSeconds = gs.dateDiff(now.getDisplayValue(), bookingStart.getDisplayValue(), true);

      if (diffSeconds < 7200) {
        return { success: false, message: 'Bookings can only be cancelled at least 2 hours before the start time.' };
      }

      bookGr.setValue('status',               'cancelled');
      bookGr.setValue('cancellation_reason',  reason || '');
      bookGr.update();

      // Release the time slot
      this._checker.releaseSlot(bookGr.getValue('sports_hall'), bookingDate, startTime, bookGr.getValue('end_time'));

      this._notifier.sendNotification({
        type:       'booking_cancelled',
        booking_id: bookingId,
        recipient:  requestedBy
      });

      gs.info('SPHALL BookingManager - Cancelled: ' + bookGr.getValue('number'));
      return { success: true, message: 'Booking cancelled successfully.' };

    } catch (e) {
      gs.error('SPHALL BookingManager.cancelBooking - ' + e.message);
      return { success: false, message: 'Error: ' + e.message };
    }
  },

  // ==================== PRIVATE: VALIDATE PARAMS ====================
  _validateBookingParams: function(params) {
    if (!params.hall_sys_id)  return { valid: false, message: 'Sports hall is required.' };
    if (!params.booking_date) return { valid: false, message: 'Booking date is required.' };
    if (!params.start_time)   return { valid: false, message: 'Start time is required.' };
    if (!params.end_time)     return { valid: false, message: 'End time is required.' };
    if (!params.purpose)      return { valid: false, message: 'Purpose is required.' };

    if (params.start_time >= params.end_time) {
      return { valid: false, message: 'End time must be after start time.' };
    }

    // Validate booking date is not in the past
    var bookDate = new GlideDate();
    bookDate.setValue(params.booking_date);
    var today = new GlideDate();
    if (bookDate.compareTo(today) < 0) {
      return { valid: false, message: 'Booking date cannot be in the past.' };
    }

    // Validate not more than 90 days ahead
    var maxDate = new GlideDate();
    maxDate.addDays(90);
    if (bookDate.compareTo(maxDate) > 0) {
      return { valid: false, message: 'Bookings cannot be made more than 90 days in advance.' };
    }

    return { valid: true };
  },

  type: 'BookingManager'
};
