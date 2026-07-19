/**
 * ============================================================
 * WIDGET: Booking Form — Server Script
 * Widget ID: sphall_booking_form
 * Handles: getSlots, checkConflict, submitBooking actions
 * ============================================================
 */
(function() {
  'use strict';

  var action = input ? input.action : null;

  // ==================== GET SLOTS ====================
  if (action === 'getSlots') {
    data.slots = [];
    var hallId = input.hall_sys_id;
    var date   = input.date;

    if (!hallId || !date) { return; }

    var slotGr = new GlideRecord('x_snc_sphall_time_slot');
    slotGr.addQuery('hall', hallId);
    slotGr.addQuery('slot_date', date);
    slotGr.orderBy('start_time');
    slotGr.query();

    while (slotGr.next()) {
      data.slots.push({
        sys_id:       slotGr.getUniqueValue(),
        slot_label:   slotGr.getValue('slot_label'),
        start_time:   slotGr.getValue('start_time'),
        end_time:     slotGr.getValue('end_time'),
        availability: slotGr.getValue('availability'),
        label:        slotGr.getValue('slot_label') ? slotGr.getValue('slot_label').substring(0, 8) : ''
      });
    }
    return;
  }

  // ==================== CHECK CONFLICT ====================
  if (action === 'checkConflict') {
    data.hasConflict = false;
    var checker = new x_snc_sphall.SlotAvailabilityChecker();
    data.hasConflict = checker.hasConflict(
      input.hall_sys_id,
      input.date,
      input.start_time,
      input.end_time
    );
    return;
  }

  // ==================== SUBMIT BOOKING ====================
  if (action === 'submitBooking') {
    try {
      var manager = new x_snc_sphall.BookingManager();
      var result = manager.createBooking({
        hall_sys_id:  input.hall_sys_id,
        booking_date: input.booking_date,
        start_time:   input.start_time,
        end_time:     input.end_time,
        purpose:      input.purpose,
        attendees:    input.attendees,
        requested_by: gs.getUserID()
      });

      data.success       = result.success;
      data.bookingNumber = result.bookingNumber;
      data.message       = result.message;
    } catch (e) {
      data.success = false;
      data.message = 'System error: ' + e.message;
      gs.error('SPHALL BookingForm - submitBooking error: ' + e.message);
    }
    return;
  }

  // ==================== INITIAL PAGE LOAD ====================
  // Get pre-selected hall from URL parameter
  data.preselectedHallId = $sp.getParameter('hallId') || '';

  // Build time options (6:00 AM to 10:00 PM, hourly)
  data.timeOptions = [];
  for (var h = 6; h <= 22; h++) {
    var label = (h < 12 ? h : (h === 12 ? 12 : h - 12)) + ':00 ' + (h < 12 ? 'AM' : 'PM');
    var value = (h < 10 ? '0' : '') + h + ':00:00';
    data.timeOptions.push({ value: value, label: label });
  }

  // Fetch available (active) halls
  data.availableHalls = [];
  var hallGr = new GlideRecord('x_snc_sphall_hall');
  hallGr.addQuery('status', 'active');
  hallGr.orderBy('hall_name');
  hallGr.query();

  while (hallGr.next()) {
    data.availableHalls.push({
      sys_id:           hallGr.getUniqueValue(),
      hall_name:        hallGr.getDisplayValue('hall_name'),
      hall_type:        hallGr.getValue('hall_type'),
      capacity:         parseInt(hallGr.getValue('capacity'), 10) || 0,
      location:         hallGr.getDisplayValue('location'),
      image_url:        hallGr.getValue('image_url') || 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=800',
      amenities:        hallGr.getValue('amenities'),
      hourly_rate:      parseFloat(hallGr.getValue('hourly_rate')) || 0,
      requires_approval: hallGr.getValue('requires_approval') === 'true'
    });
  }

  data.slots = [];

})();
