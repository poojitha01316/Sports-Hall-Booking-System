/**
 * ============================================================
 * WIDGET: Hall Detail — Server Script
 * Widget ID: sphall_hall_detail
 * ============================================================
 */
(function() {
  'use strict';

  data.defaultImage = 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=1200&q=80';
  data.hall  = null;
  data.stats = { totalBookings: 0, thisMonth: 0 };
  data.weekBookings = [];
  data.recentBookings = [];

  // ---- Get hallId from URL parameter ----
  var hallId = $sp.getParameter('hallId');
  if (!hallId) { return; }

  // ---- Load Hall record ----
  try {
    var hallGr = new GlideRecord('x_snc_sphall_hall');
    if (!hallGr.get(hallId)) { return; }

    data.hall = {
      sys_id:            hallGr.getUniqueValue(),
      hall_name:         hallGr.getDisplayValue('hall_name'),
      hall_type:         hallGr.getValue('hall_type'),
      capacity:          parseInt(hallGr.getValue('capacity'), 10) || 0,
      location:          hallGr.getDisplayValue('location'),
      description:       hallGr.getValue('description'),
      status:            hallGr.getValue('status'),
      image_url:         hallGr.getValue('image_url') || data.defaultImage,
      amenities:         hallGr.getValue('amenities'),
      hourly_rate:       parseFloat(hallGr.getValue('hourly_rate')) || 0,
      requires_approval: hallGr.getValue('requires_approval') === 'true'
    };
  } catch (e) {
    gs.error('SPHALL HallDetail - hall load: ' + e.message);
    return;
  }

  // ---- Booking Stats ----
  try {
    var totalGr = new GlideAggregate('x_snc_sphall_booking');
    totalGr.addQuery('sports_hall', hallId);
    totalGr.addAggregate('COUNT');
    totalGr.query();
    if (totalGr.next()) { data.stats.totalBookings = parseInt(totalGr.getAggregate('COUNT'), 10); }

    var today = new GlideDate();
    var monthStart = today.getYear() + '-' + gs.padStart(String(today.getMonthOfYear()), 2, '0') + '-01';
    var monthGr = new GlideAggregate('x_snc_sphall_booking');
    monthGr.addQuery('sports_hall', hallId);
    monthGr.addQuery('booking_date', '>=', monthStart);
    monthGr.addAggregate('COUNT');
    monthGr.query();
    if (monthGr.next()) { data.stats.thisMonth = parseInt(monthGr.getAggregate('COUNT'), 10); }
  } catch (e) {
    gs.error('SPHALL HallDetail - stats: ' + e.message);
  }

  // ---- Week Bookings (for availability calendar: next 7 days) ----
  try {
    var todayDate = new GlideDate();
    var weekEnd   = new GlideDate();
    weekEnd.addDays(13); // 2 weeks of data

    var wbGr = new GlideRecord('x_snc_sphall_booking');
    wbGr.addQuery('sports_hall', hallId);
    wbGr.addQuery('booking_date', '>=', todayDate.getValue());
    wbGr.addQuery('booking_date', '<=', weekEnd.getValue());
    wbGr.addQuery('status', 'IN', 'pending,approved');
    wbGr.query();

    while (wbGr.next()) {
      data.weekBookings.push({
        booking_date: wbGr.getValue('booking_date'),
        start_time:   wbGr.getValue('start_time'),
        end_time:     wbGr.getValue('end_time'),
        status:       wbGr.getValue('status')
      });
    }
  } catch (e) {
    gs.error('SPHALL HallDetail - weekBookings: ' + e.message);
  }

  // ---- Recent Bookings for activity feed ----
  try {
    var recentGr = new GlideRecord('x_snc_sphall_booking');
    recentGr.addQuery('sports_hall', hallId);
    recentGr.addQuery('status', 'IN', 'approved,completed');
    recentGr.orderByDesc('booking_date');
    recentGr.setLimit(5);
    recentGr.query();

    while (recentGr.next()) {
      var uName = recentGr.getDisplayValue('requested_by');
      data.recentBookings.push({
        user_name:    uName ? uName.split(' ')[0] + ' ' + (uName.split(' ')[1] ? uName.split(' ')[1][0] + '.' : '') : 'User',
        user_initial: uName ? uName[0] : 'U',
        booking_date: recentGr.getValue('booking_date'),
        start_time:   recentGr.getValue('start_time'),
        end_time:     recentGr.getValue('end_time'),
        purpose:      recentGr.getValue('purpose'),
        status:       recentGr.getValue('status')
      });
    }
  } catch (e) {
    gs.error('SPHALL HallDetail - recentBookings: ' + e.message);
  }

  data.loading = false;

})();
