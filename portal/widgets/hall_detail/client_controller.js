/**
 * ============================================================
 * WIDGET: Hall Detail — Client Controller
 * Widget ID: sphall_hall_detail
 * ============================================================
 */
function HallDetailController($scope, $location) {
  'use strict';

  var c = this;

  c.init = function() {
    if (!c.data.hall) { return; }

    // Pre-process amenities
    c.data.hall.amenitiesList = c.data.hall.amenities
      ? c.data.hall.amenities.split(',').map(function(a) { return a.trim(); }).filter(Boolean)
      : [];

    // Build 7-day calendar starting from currentWeekStart
    c.currentWeekOffset = 0;
    c.buildWeek();
  };

  // ==================== CALENDAR ====================
  c.buildWeek = function() {
    var today = new Date();
    today.setHours(0, 0, 0, 0);

    // Week start = today + offset * 7 days
    var weekStart = new Date(today);
    weekStart.setDate(weekStart.getDate() + (c.currentWeekOffset * 7));

    var dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var weekEnd  = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    c.weekLabel  = c.formatDateShort(weekStart) + ' – ' + c.formatDateShort(weekEnd);
    c.weekDays   = [];

    // Get all existing bookings for this week from data
    var weekBookings = c.data.weekBookings || [];

    for (var d = 0; d < 7; d++) {
      var day = new Date(weekStart);
      day.setDate(weekStart.getDate() + d);
      var dayStr = c.toDateStr(day);

      var bookedRanges = weekBookings.filter(function(b) { return b.booking_date === dayStr; });

      var slots = [];
      for (var h = 6; h < 22; h++) {
        var startH = (h < 10 ? '0' : '') + h + ':00:00';
        var endH   = (h + 1 < 10 ? '0' : '') + (h + 1) + ':00:00';

        var isPast = day < today || (day.getTime() === today.getTime() && h < new Date().getHours());

        var isBooked = bookedRanges.some(function(b) {
          return b.start_time <= startH && b.end_time > startH;
        });

        slots.push({
          startTime:  startH,
          shortLabel: (h % 12 || 12) + (h < 12 ? 'a' : 'p'),
          label:      (h % 12 || 12) + ':00 ' + (h < 12 ? 'AM' : 'PM'),
          availability: isPast ? 'past' : (isBooked ? 'booked' : 'available')
        });
      }

      c.weekDays.push({
        date:    dayStr,
        dayName: dayNames[day.getDay()],
        dayNum:  day.getDate(),
        isToday: day.getTime() === today.getTime(),
        isPast:  day < today,
        slots:   slots
      });
    }
  };

  c.prevWeek = function() {
    if (c.currentWeekOffset > 0) {
      c.currentWeekOffset--;
      c.buildWeek();
    }
  };

  c.nextWeek = function() {
    if (c.currentWeekOffset < 12) { // Max 12 weeks ahead
      c.currentWeekOffset++;
      c.buildWeek();
    }
  };

  // ==================== HELPERS ====================
  c.getDurationHours = function() {
    // Hall's operating hours per day: 6AM – 10PM = 16 hours
    return 16;
  };

  c.getStatusBadge = function(status) {
    return { 'active': 'badge-available', 'maintenance': 'badge-maintenance', 'inactive': 'badge-cancelled' }[status] || 'badge-cancelled';
  };

  c.getStatusLabel = function(status) {
    return { 'active': 'Available', 'maintenance': 'Under Maintenance', 'inactive': 'Inactive' }[status] || status;
  };

  c.getHallTypeLabel = function(type) {
    return { 'indoor_court': 'Indoor Court', 'outdoor_ground': 'Outdoor Ground', 'swimming_pool': 'Swimming Pool', 'gymnasium': 'Gymnasium', 'multipurpose': 'Multipurpose Hall' }[type] || type;
  };

  c.getHallIcon = function(type) {
    return { 'indoor_court': '🏀', 'outdoor_ground': '⚽', 'swimming_pool': '🏊', 'gymnasium': '💪', 'multipurpose': '🏟️' }[type] || '🏃';
  };

  c.formatDate = function(d) {
    if (!d) return '';
    return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  c.formatDateShort = function(d) {
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };

  c.formatTime = function(t) {
    if (!t) return '';
    var h = parseInt(t.split(':')[0], 10);
    var m = t.split(':')[1];
    return (h % 12 || 12) + ':' + m + ' ' + (h < 12 ? 'AM' : 'PM');
  };

  c.toDateStr = function(d) {
    var y = d.getFullYear();
    var m = ('0' + (d.getMonth() + 1)).slice(-2);
    var day = ('0' + d.getDate()).slice(-2);
    return y + '-' + m + '-' + day;
  };

  c.init();
}
