/**
 * ============================================================
 * WIDGET: Hero Banner — Server Script
 * Widget ID: sphall_hero_banner
 * Description: Fetches stats, featured halls, and announcement
 *              from the ServiceNow database.
 * ============================================================
 */
(function() {
  'use strict';

  // ==================== QUICK FILTERS ====================
  data.quickFilters = [
    { label: 'Indoor Courts', value: 'indoor_court',    icon: '🏀' },
    { label: 'Outdoor',       value: 'outdoor_ground',  icon: '⚽' },
    { label: 'Swimming',      value: 'swimming_pool',   icon: '🏊' },
    { label: 'Gymnasium',     value: 'gymnasium',       icon: '💪' },
    { label: 'Multipurpose',  value: 'multipurpose',    icon: '🏟️' }
  ];

  // ==================== DEFAULT IMAGE ====================
  data.defaultImage = 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=800&q=80';

  // ==================== STATS ====================
  try {
    // Total Active Halls
    var hallGr = new GlideAggregate('x_snc_sphall_hall');
    hallGr.addQuery('status', 'active');
    hallGr.addAggregate('COUNT');
    hallGr.query();
    var totalHalls = 0;
    if (hallGr.next()) {
      totalHalls = parseInt(hallGr.getAggregate('COUNT'), 10);
    }

    // Total Bookings This Month
    var today = new GlideDateTime();
    var monthStart = new GlideDateTime();
    monthStart.setDisplayValue(today.getYear() + '-' + gs.padStart(String(today.getMonthLocalTime()), 2, '0') + '-01 00:00:00');

    var bookGr = new GlideAggregate('x_snc_sphall_booking');
    bookGr.addQuery('requested_on', '>=', monthStart.getDisplayValue());
    bookGr.addAggregate('COUNT');
    bookGr.query();
    var monthlyBookings = 0;
    if (bookGr.next()) {
      monthlyBookings = parseInt(bookGr.getAggregate('COUNT'), 10);
    }

    // Total Users with bookings
    var userGr = new GlideAggregate('x_snc_sphall_booking');
    userGr.groupBy('requested_by');
    userGr.addAggregate('COUNT');
    userGr.query();
    var activeUsers = 0;
    while (userGr.next()) { activeUsers++; }

    // Total Approved Bookings
    var approvedGr = new GlideAggregate('x_snc_sphall_booking');
    approvedGr.addQuery('status', 'approved');
    approvedGr.addAggregate('COUNT');
    approvedGr.query();
    var totalApproved = 0;
    if (approvedGr.next()) {
      totalApproved = parseInt(approvedGr.getAggregate('COUNT'), 10);
    }

    data.stats = [
      { value: totalHalls,      suffix: '+', label: 'Sports Halls' },
      { value: monthlyBookings, suffix: '+', label: 'Bookings This Month' },
      { value: activeUsers,     suffix: '+', label: 'Active Users' },
      { value: totalApproved,   suffix: '+', label: 'Successful Bookings' }
    ];
  } catch (e) {
    // Fallback static stats
    data.stats = [
      { value: 8,   suffix: '+', label: 'Sports Halls' },
      { value: 150, suffix: '+', label: 'Bookings This Month' },
      { value: 500, suffix: '+', label: 'Active Users' },
      { value: 1200, suffix: '+', label: 'Successful Bookings' }
    ];
    gs.error('SPHALL HeroBanner - Stats error: ' + e.message);
  }

  // ==================== FEATURED HALLS (limit 3) ====================
  try {
    var featuredGr = new GlideRecord('x_snc_sphall_hall');
    featuredGr.addQuery('status', '!=', 'inactive');
    featuredGr.orderBy('hall_name');
    featuredGr.setLimit(3);
    featuredGr.query();

    data.featuredHalls = [];
    while (featuredGr.next()) {
      data.featuredHalls.push({
        sys_id:           featuredGr.getUniqueValue(),
        hall_name:        featuredGr.getDisplayValue('hall_name'),
        hall_type:        featuredGr.getValue('hall_type'),
        capacity:         featuredGr.getValue('capacity'),
        location:         featuredGr.getDisplayValue('location'),
        status:           featuredGr.getValue('status'),
        image_url:        featuredGr.getValue('image_url'),
        hourly_rate:      parseFloat(featuredGr.getValue('hourly_rate')) || 0,
        requires_approval: featuredGr.getValue('requires_approval') === 'true'
      });
    }
  } catch (e) {
    data.featuredHalls = [];
    gs.error('SPHALL HeroBanner - FeaturedHalls error: ' + e.message);
  }

  // ==================== ANNOUNCEMENT ====================
  // In production this could come from a sys_properties or custom table
  data.announcement = gs.getProperty('x_snc_sphall.portal.announcement', '');
  if (!data.announcement) {
    data.announcement = null; // Hide if empty
  }

  data.loading = false;

})();
