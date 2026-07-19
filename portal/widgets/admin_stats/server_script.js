/**
 * ============================================================
 * WIDGET: Admin Stats — Server Script
 * Widget ID: sphall_admin_stats
 * ============================================================
 */
(function() {
  'use strict';

  // Check admin/manager role
  data.isAdmin = gs.hasRole('x_snc_sphall_admin') || gs.hasRole('x_snc_sphall_manager');
  if (!data.isAdmin) { return; }

  var action = input ? input.action : null;

  // ==================== APPROVE BOOKING ====================
  if (action === 'approveBooking') {
    try {
      var manager = new x_snc_sphall.BookingManager();
      var r = manager.approveBooking(input.booking_id, gs.getUserID());
      data.success = r.success;
      data.message = r.message;
    } catch(e) {
      data.success = false; data.message = e.message;
    }
    return;
  }

  // ==================== REJECT BOOKING ====================
  if (action === 'rejectBooking') {
    try {
      var mgr = new x_snc_sphall.BookingManager();
      var res = mgr.rejectBooking(input.booking_id, input.reason, gs.getUserID());
      data.success = res.success;
      data.message = res.message;
    } catch(e) {
      data.success = false; data.message = e.message;
    }
    return;
  }

  // ==================== GET TREND DATA ====================
  if (action === 'getTrendData') {
    var days = parseInt(input.period, 10) || 7;
    data.trendData = _buildTrendData(days);
    return;
  }

  // ==================== INITIAL PAGE LOAD ====================

  var today     = new GlideDate();
  var yesterday = new GlideDate();
  yesterday.addDays(-1);
  var monthStart = new GlideDateTime();
  var curMonth   = today.getYear() + '-' + gs.padStart(String(today.getMonthOfYear()), 2, '0') + '-01';
  monthStart.setDisplayValue(curMonth + ' 00:00:00');

  // --- Today's bookings ---
  var todayGr = new GlideAggregate('x_snc_sphall_booking');
  todayGr.addQuery('booking_date', today.getValue());
  todayGr.addAggregate('COUNT');
  todayGr.query();
  var todayCount = 0;
  if (todayGr.next()) { todayCount = parseInt(todayGr.getAggregate('COUNT'), 10); }

  // --- Yesterday's bookings ---
  var ystGr = new GlideAggregate('x_snc_sphall_booking');
  ystGr.addQuery('booking_date', yesterday.getValue());
  ystGr.addAggregate('COUNT');
  ystGr.query();
  var ystCount = 0;
  if (ystGr.next()) { ystCount = parseInt(ystGr.getAggregate('COUNT'), 10); }

  var todayTrend = ystCount > 0 ? Math.round(((todayCount - ystCount) / ystCount) * 100) : 0;

  // --- Pending approvals ---
  var pendGr = new GlideAggregate('x_snc_sphall_booking');
  pendGr.addQuery('status', 'pending');
  pendGr.addAggregate('COUNT');
  pendGr.query();
  var pendingCount = 0;
  if (pendGr.next()) { pendingCount = parseInt(pendGr.getAggregate('COUNT'), 10); }

  // --- Active halls ---
  var activeHallGr = new GlideAggregate('x_snc_sphall_hall');
  activeHallGr.addQuery('status', 'active');
  activeHallGr.addAggregate('COUNT');
  activeHallGr.query();
  var activeHalls = 0;
  if (activeHallGr.next()) { activeHalls = parseInt(activeHallGr.getAggregate('COUNT'), 10); }

  var totalHallGr = new GlideAggregate('x_snc_sphall_hall');
  totalHallGr.addAggregate('COUNT');
  totalHallGr.query();
  var totalHalls = 0;
  if (totalHallGr.next()) { totalHalls = parseInt(totalHallGr.getAggregate('COUNT'), 10); }

  // --- Monthly approved ---
  var approvedGr = new GlideAggregate('x_snc_sphall_booking');
  approvedGr.addQuery('status', 'approved');
  approvedGr.addQuery('requested_on', '>=', monthStart.getDisplayValue());
  approvedGr.addAggregate('COUNT');
  approvedGr.query();
  var monthlyApproved = 0;
  if (approvedGr.next()) { monthlyApproved = parseInt(approvedGr.getAggregate('COUNT'), 10); }

  // --- Monthly total ---
  var monthTotalGr = new GlideAggregate('x_snc_sphall_booking');
  monthTotalGr.addQuery('requested_on', '>=', monthStart.getDisplayValue());
  monthTotalGr.addAggregate('COUNT');
  monthTotalGr.query();
  var monthTotal = 0;
  if (monthTotalGr.next()) { monthTotal = parseInt(monthTotalGr.getAggregate('COUNT'), 10); }
  var approvalRate = monthTotal > 0 ? Math.round((monthlyApproved / monthTotal) * 100) : 0;

  data.stats = {
    todayBookings:   todayCount,
    todayTrend:      todayTrend,
    pendingApprovals: pendingCount,
    activeHalls:     activeHalls,
    totalHalls:      totalHalls,
    monthlyApproved: monthlyApproved,
    approvalRate:    approvalRate
  };

  // --- Pending bookings list ---
  data.pendingBookings = [];
  var pendListGr = new GlideRecord('x_snc_sphall_booking');
  pendListGr.addQuery('status', 'pending');
  pendListGr.orderBy('requested_on');
  pendListGr.setLimit(20);
  pendListGr.query();

  while (pendListGr.next()) {
    var hallType2 = '';
    try {
      var hg = new GlideRecord('x_snc_sphall_hall');
      if (hg.get(pendListGr.getValue('sports_hall'))) { hallType2 = hg.getValue('hall_type'); }
    } catch(ignore) {}

    data.pendingBookings.push({
      sys_id:            pendListGr.getUniqueValue(),
      number:            pendListGr.getValue('number'),
      requested_by_name: pendListGr.getDisplayValue('requested_by'),
      hall_name:         pendListGr.getDisplayValue('sports_hall'),
      hall_type:         hallType2,
      booking_date:      pendListGr.getValue('booking_date'),
      start_time:        pendListGr.getValue('start_time'),
      end_time:          pendListGr.getValue('end_time'),
      purpose:           pendListGr.getValue('purpose')
    });
  }

  // --- Recent bookings ---
  data.recentBookings = [];
  var recentGr = new GlideRecord('x_snc_sphall_booking');
  recentGr.orderByDesc('requested_on');
  recentGr.setLimit(10);
  recentGr.query();
  while (recentGr.next()) {
    data.recentBookings.push({
      number: recentGr.getValue('number'),
      hall_name: recentGr.getDisplayValue('sports_hall'),
      requested_by_name: recentGr.getDisplayValue('requested_by'),
      booking_date: recentGr.getValue('booking_date'),
      status: recentGr.getValue('status')
    });
  }

  // --- Hall type distribution ---
  var typeColors = { 'indoor_court': '#1565C0', 'outdoor_ground': '#2E7D32', 'swimming_pool': '#006064', 'gymnasium': '#E65100', 'multipurpose': '#6A1B9A' };
  var typeLabels = { 'indoor_court': 'Indoor Court', 'outdoor_ground': 'Outdoor Ground', 'swimming_pool': 'Swimming Pool', 'gymnasium': 'Gymnasium', 'multipurpose': 'Multipurpose' };
  var typeGr = new GlideAggregate('x_snc_sphall_booking');
  typeGr.groupBy('sports_hall.hall_type');
  typeGr.addAggregate('COUNT');
  typeGr.query();

  data.hallTypeData = [];
  while (typeGr.next()) {
    var ht = typeGr.getValue('sports_hall.hall_type');
    data.hallTypeData.push({
      label: typeLabels[ht] || ht,
      count: parseInt(typeGr.getAggregate('COUNT'), 10),
      color: typeColors[ht] || '#999'
    });
  }

  // --- Hall utilization ---
  data.hallsStatus = [];
  var allHallsGr = new GlideRecord('x_snc_sphall_hall');
  allHallsGr.addQuery('status', 'active');
  allHallsGr.orderBy('hall_name');
  allHallsGr.query();

  while (allHallsGr.next()) {
    var hid = allHallsGr.getUniqueValue();
    var hBookGr = new GlideAggregate('x_snc_sphall_booking');
    hBookGr.addQuery('sports_hall', hid);
    hBookGr.addQuery('requested_on', '>=', monthStart.getDisplayValue());
    hBookGr.addQuery('status', 'IN', 'approved,completed');
    hBookGr.addAggregate('COUNT');
    hBookGr.query();
    var hCount = 0;
    if (hBookGr.next()) { hCount = parseInt(hBookGr.getAggregate('COUNT'), 10); }
    var maxPerMonth = 30 * 2; // assume max 2 bookings/day
    var util = Math.min(100, Math.round((hCount / maxPerMonth) * 100));

    data.hallsStatus.push({
      hall_name: allHallsGr.getDisplayValue('hall_name'),
      hall_type: allHallsGr.getValue('hall_type'),
      bookings_this_month: hCount,
      utilization: util
    });
  }

  // --- Trend data (7 days default) ---
  data.trendData = _buildTrendData(7);

  function _buildTrendData(days) {
    var labels = [], values = [];
    for (var i = days - 1; i >= 0; i--) {
      var d = new GlideDate();
      d.addDays(-i);
      var dayGr2 = new GlideAggregate('x_snc_sphall_booking');
      dayGr2.addQuery('booking_date', d.getValue());
      dayGr2.addAggregate('COUNT');
      dayGr2.query();
      var cnt = 0;
      if (dayGr2.next()) { cnt = parseInt(dayGr2.getAggregate('COUNT'), 10); }
      labels.push(d.getDisplayValue());
      values.push(cnt);
    }
    return { labels: labels, values: values };
  }

})();
