/**
 * ============================================================
 * SCRIPT INCLUDE: ReportingService
 * Application: x_snc_sphall
 * Access: Public
 * Description: Generates analytics and report data for the
 *              admin dashboard and report pages.
 * ============================================================
 */
var ReportingService = Class.create();

ReportingService.prototype = {
  initialize: function() {},

  /**
   * Returns bookings per hall aggregated for a date range.
   */
  getBookingsPerHall: function(fromDate, toDate) {
    var results = [];
    var gr = new GlideAggregate('x_snc_sphall_booking');
    if (fromDate) { gr.addQuery('booking_date', '>=', fromDate); }
    if (toDate)   { gr.addQuery('booking_date', '<=', toDate); }
    gr.groupBy('sports_hall');
    gr.addAggregate('COUNT');
    gr.orderByAggregate('COUNT', false);
    gr.query();

    while (gr.next()) {
      results.push({
        hall_id:   gr.getValue('sports_hall'),
        hall_name: gr.getDisplayValue('sports_hall'),
        count:     parseInt(gr.getAggregate('COUNT'), 10)
      });
    }
    return results;
  },

  /**
   * Returns monthly booking counts for the past N months.
   */
  getMonthlyTrend: function(months) {
    months = months || 6;
    var results = [];

    for (var i = months - 1; i >= 0; i--) {
      var d = new GlideDate();
      d.addMonthsUTC(-i);
      var year  = d.getYear();
      var month = gs.padStart(String(d.getMonthOfYear()), 2, '0');
      var start = year + '-' + month + '-01';
      var endDt = new GlideDate();
      endDt.setValue(start);
      endDt.addMonthsUTC(1);
      endDt.addDays(-1);
      var end = endDt.getValue();

      var ag = new GlideAggregate('x_snc_sphall_booking');
      ag.addQuery('booking_date', '>=', start);
      ag.addQuery('booking_date', '<=', end);
      ag.addAggregate('COUNT');
      ag.query();

      var cnt = 0;
      if (ag.next()) { cnt = parseInt(ag.getAggregate('COUNT'), 10); }
      results.push({ month: year + '-' + month, count: cnt });
    }
    return results;
  },

  /**
   * Returns the most popular halls by booking count.
   */
  getMostPopularHalls: function(limit) {
    limit = limit || 5;
    var res = this.getBookingsPerHall(null, null);
    return res.slice(0, limit);
  },

  /**
   * Returns bookings grouped by status.
   */
  getStatusBreakdown: function() {
    var results = {};
    var statuses = ['pending', 'approved', 'rejected', 'cancelled', 'completed'];

    statuses.forEach(function(s) {
      var ag = new GlideAggregate('x_snc_sphall_booking');
      ag.addQuery('status', s);
      ag.addAggregate('COUNT');
      ag.query();
      var cnt = 0;
      if (ag.next()) { cnt = parseInt(ag.getAggregate('COUNT'), 10); }
      results[s] = cnt;
    });
    return results;
  },

  /**
   * Returns bookings for a specific date range with full details.
   */
  getBookingReport: function(fromDate, toDate, status, hallId) {
    var bookings = [];
    var gr = new GlideRecord('x_snc_sphall_booking');
    if (fromDate) { gr.addQuery('booking_date', '>=', fromDate); }
    if (toDate)   { gr.addQuery('booking_date', '<=', toDate); }
    if (status)   { gr.addQuery('status', status); }
    if (hallId)   { gr.addQuery('sports_hall', hallId); }
    gr.orderByDesc('booking_date');
    gr.setLimit(500);
    gr.query();

    while (gr.next()) {
      bookings.push({
        number:      gr.getValue('number'),
        user:        gr.getDisplayValue('requested_by'),
        hall:        gr.getDisplayValue('sports_hall'),
        date:        gr.getValue('booking_date'),
        start:       gr.getValue('start_time'),
        end:         gr.getValue('end_time'),
        purpose:     gr.getValue('purpose'),
        attendees:   gr.getValue('attendees'),
        status:      gr.getValue('status'),
        approved_by: gr.getDisplayValue('approved_by'),
        submitted:   gr.getValue('requested_on')
      });
    }
    return bookings;
  },

  type: 'ReportingService'
};
