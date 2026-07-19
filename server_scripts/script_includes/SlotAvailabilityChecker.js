/**
 * ============================================================
 * SCRIPT INCLUDE: SlotAvailabilityChecker
 * Application: x_snc_sphall
 * Access: Public
 * Description: Checks and manages time slot availability for
 *              sports halls. Prevents overlapping bookings.
 * ============================================================
 */
var SlotAvailabilityChecker = Class.create();

SlotAvailabilityChecker.prototype = {
  initialize: function() {},

  // ==================== CHECK CONFLICT ====================
  /**
   * Returns true if there is an overlapping booking for the given hall, date, and time range.
   * Overlap logic: existing.start < new.end AND existing.end > new.start
   */
  hasConflict: function(hallId, date, startTime, endTime) {
    try {
      var gr = new GlideRecord('x_snc_sphall_booking');
      gr.addQuery('sports_hall', hallId);
      gr.addQuery('booking_date', date);
      gr.addQuery('status', 'IN', 'pending,approved'); // Only active bookings block slots
      gr.addQuery('start_time', '<', endTime);
      gr.addQuery('end_time',   '>',  startTime);
      gr.query();
      return gr.hasNext();
    } catch (e) {
      gs.error('SPHALL SlotAvailabilityChecker.hasConflict - ' + e.message);
      return false;
    }
  },

  // ==================== GET SLOT STATUS FOR A DATE ====================
  /**
   * Returns an array of hourly slot objects for a hall on a specific date.
   * Shows which slots are available, booked, or blocked.
   */
  getSlotsForDate: function(hallId, date) {
    var slots = [];
    var slotMap = {};

    try {
      // First check time_slot table for pre-defined slots
      var slotGr = new GlideRecord('x_snc_sphall_time_slot');
      slotGr.addQuery('hall', hallId);
      slotGr.addQuery('slot_date', date);
      slotGr.orderBy('start_time');
      slotGr.query();

      if (slotGr.hasNext()) {
        while (slotGr.next()) {
          slots.push({
            sys_id:       slotGr.getUniqueValue(),
            start_time:   slotGr.getValue('start_time'),
            end_time:     slotGr.getValue('end_time'),
            slot_label:   slotGr.getValue('slot_label'),
            availability: slotGr.getValue('availability'),
            label:        this._formatShortTime(slotGr.getValue('start_time'))
          });
        }
        return slots;
      }

      // Dynamically generate hourly slots from 06:00 to 22:00
      // and check each against existing bookings
      for (var h = 6; h < 22; h++) {
        var startH = (h < 10 ? '0' : '') + h + ':00:00';
        var endH   = (h + 1 < 10 ? '0' : '') + (h + 1) + ':00:00';
        var conflict = this.hasConflict(hallId, date, startH, endH);
        var label = this._formatShortTime(startH);

        slots.push({
          start_time:   startH,
          end_time:     endH,
          slot_label:   label + ' - ' + this._formatShortTime(endH),
          availability: conflict ? 'booked' : 'available',
          label:        label
        });
      }
    } catch (e) {
      gs.error('SPHALL SlotAvailabilityChecker.getSlotsForDate - ' + e.message);
    }

    return slots;
  },

  // ==================== MARK SLOT BOOKED ====================
  /**
   * Updates or creates time slot records to mark a range as booked.
   */
  markSlotBooked: function(hallId, date, startTime, endTime, bookingId) {
    try {
      var slotGr = new GlideRecord('x_snc_sphall_time_slot');
      slotGr.addQuery('hall', hallId);
      slotGr.addQuery('slot_date', date);
      slotGr.addQuery('start_time', '>=', startTime);
      slotGr.addQuery('end_time',   '<=', endTime);
      slotGr.query();

      if (slotGr.hasNext()) {
        while (slotGr.next()) {
          slotGr.setValue('availability', 'booked');
          slotGr.setValue('booking', bookingId);
          slotGr.update();
        }
      } else {
        // Create a composite slot record
        var newSlot = new GlideRecord('x_snc_sphall_time_slot');
        newSlot.initialize();
        newSlot.setValue('hall',         hallId);
        newSlot.setValue('slot_date',    date);
        newSlot.setValue('start_time',   startTime);
        newSlot.setValue('end_time',     endTime);
        newSlot.setValue('availability', 'booked');
        newSlot.setValue('booking',      bookingId);
        newSlot.setValue('slot_label',   this._formatShortTime(startTime) + ' - ' + this._formatShortTime(endTime));
        newSlot.insert();
      }
    } catch (e) {
      gs.error('SPHALL SlotAvailabilityChecker.markSlotBooked - ' + e.message);
    }
  },

  // ==================== RELEASE SLOT ====================
  /**
   * Marks time slots as available again (on rejection or cancellation).
   */
  releaseSlot: function(hallId, date, startTime, endTime) {
    try {
      var slotGr = new GlideRecord('x_snc_sphall_time_slot');
      slotGr.addQuery('hall', hallId);
      slotGr.addQuery('slot_date', date);
      slotGr.addQuery('availability', 'booked');
      slotGr.query();

      while (slotGr.next()) {
        var s = slotGr.getValue('start_time');
        var e = slotGr.getValue('end_time');
        // Release if this slot overlaps with the freed range
        if (s < endTime && e > startTime) {
          slotGr.setValue('availability', 'available');
          slotGr.setValue('booking', '');
          slotGr.update();
        }
      }
    } catch (e) {
      gs.error('SPHALL SlotAvailabilityChecker.releaseSlot - ' + e.message);
    }
  },

  // ==================== GENERATE SLOTS FOR HALL ====================
  /**
   * Generates time slots for a hall for the next N days (used by scheduled job).
   */
  generateSlotsForHall: function(hallId, daysAhead) {
    daysAhead = daysAhead || 30;
    var count = 0;

    for (var d = 0; d <= daysAhead; d++) {
      var dt = new GlideDate();
      dt.addDays(d);
      var date = dt.getValue();

      // Skip if slots already exist for this date
      var existing = new GlideAggregate('x_snc_sphall_time_slot');
      existing.addQuery('hall', hallId);
      existing.addQuery('slot_date', date);
      existing.addAggregate('COUNT');
      existing.query();
      if (existing.next() && parseInt(existing.getAggregate('COUNT')) > 0) { continue; }

      for (var h = 6; h < 22; h++) {
        var startT = (h < 10 ? '0' : '') + h + ':00:00';
        var endT   = (h + 1 < 10 ? '0' : '') + (h + 1) + ':00:00';
        var slotLabel = this._formatShortTime(startT) + ' - ' + this._formatShortTime(endT);

        var slotGr = new GlideRecord('x_snc_sphall_time_slot');
        slotGr.initialize();
        slotGr.setValue('hall',         hallId);
        slotGr.setValue('slot_date',    date);
        slotGr.setValue('start_time',   startT);
        slotGr.setValue('end_time',     endT);
        slotGr.setValue('availability', 'available');
        slotGr.setValue('slot_label',   slotLabel);
        slotGr.insert();
        count++;
      }
    }

    gs.info('SPHALL SlotAvailabilityChecker - Generated ' + count + ' slots for hall: ' + hallId);
    return count;
  },

  // ==================== PRIVATE HELPERS ====================
  _formatShortTime: function(timeStr) {
    if (!timeStr) return '';
    var parts = timeStr.split(':');
    var h = parseInt(parts[0], 10);
    var ampm = h < 12 ? 'AM' : 'PM';
    h = h % 12 || 12;
    return h + ':00 ' + ampm;
  },

  type: 'SlotAvailabilityChecker'
};
