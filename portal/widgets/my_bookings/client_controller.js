/**
 * ============================================================
 * WIDGET: My Bookings — Client Controller
 * Widget ID: sphall_my_bookings
 * ============================================================
 */
function MyBookingsController($scope) {
  'use strict';

  var c = this;
  var PAGE_SIZE = 5;

  c.init = function() {
    c.activeTab    = 'all';
    c.search       = '';
    c.sortBy       = 'date_desc';
    c.currentPage  = 1;
    c.showCancelModal = false;
    c.cancelTarget = null;
    c.cancelReason = '';
    c.data.cancelling = false;

    // Build tab counts
    c.data.tabs = [
      { label: 'All',       value: 'all',       icon: '📋', count: c.data.bookings.length },
      { label: 'Pending',   value: 'pending',   icon: '⏳', count: c.countByStatus('pending') },
      { label: 'Approved',  value: 'approved',  icon: '✅', count: c.countByStatus('approved') },
      { label: 'Rejected',  value: 'rejected',  icon: '❌', count: c.countByStatus('rejected') },
      { label: 'Cancelled', value: 'cancelled', icon: '🚫', count: c.countByStatus('cancelled') },
      { label: 'Completed', value: 'completed', icon: '🏁', count: c.countByStatus('completed') }
    ];

    c.applyFilters();
  };

  // ==================== FILTERING ====================
  c.setTab = function(tab) {
    c.activeTab   = tab;
    c.currentPage = 1;
    c.applyFilters();
  };

  c.applyFilters = function() {
    var bookings = c.data.bookings || [];

    // Tab filter
    if (c.activeTab !== 'all') {
      bookings = bookings.filter(function(b) { return b.status === c.activeTab; });
    }

    // Search
    if (c.search) {
      var q = c.search.toLowerCase();
      bookings = bookings.filter(function(b) {
        return (b.number && b.number.toLowerCase().indexOf(q) > -1) ||
               (b.sports_hall_name && b.sports_hall_name.toLowerCase().indexOf(q) > -1) ||
               (b.purpose && b.purpose.toLowerCase().indexOf(q) > -1);
      });
    }

    // Sort
    bookings = bookings.sort(function(a, b) {
      switch (c.sortBy) {
        case 'date_asc':  return new Date(a.booking_date) - new Date(b.booking_date);
        case 'date_desc': return new Date(b.booking_date) - new Date(a.booking_date);
        case 'hall_name': return a.sports_hall_name.localeCompare(b.sports_hall_name);
        default:          return 0;
      }
    });

    c.filteredBookings = bookings;
    c.currentPage = 1;
    c.updatePagination();
  };

  // ==================== PAGINATION ====================
  c.updatePagination = function() {
    c.totalPages = Math.ceil(c.filteredBookings.length / PAGE_SIZE);
    c.pageRange  = [];
    for (var i = 1; i <= c.totalPages; i++) { c.pageRange.push(i); }
    c.slicePage();
  };

  c.slicePage = function() {
    var start = (c.currentPage - 1) * PAGE_SIZE;
    c.pagedBookings = c.filteredBookings.slice(start, start + PAGE_SIZE);
  };

  c.goToPage = function(p) { c.currentPage = p; c.slicePage(); };
  c.prevPage = function() { if (c.currentPage > 1) c.goToPage(c.currentPage - 1); };
  c.nextPage = function() { if (c.currentPage < c.totalPages) c.goToPage(c.currentPage + 1); };

  // ==================== CANCEL LOGIC ====================
  c.canCancel = function(booking) {
    if (booking.status !== 'pending' && booking.status !== 'approved') return false;
    // Must be at least 2 hours before start
    var bookingStart = new Date(booking.booking_date + 'T' + booking.start_time);
    var now = new Date();
    var diffHours = (bookingStart - now) / 3600000;
    return diffHours >= 2;
  };

  c.confirmCancel = function(booking) {
    c.cancelTarget = booking;
    c.cancelReason = '';
    c.showCancelModal = true;
  };

  c.closeCancelModal = function() {
    c.showCancelModal = false;
    c.cancelTarget = null;
  };

  c.doCancel = function() {
    if (!c.cancelTarget) return;
    c.data.cancelling = true;

    c.server.get({
      action:       'cancelBooking',
      booking_id:   c.cancelTarget.sys_id,
      cancel_reason: c.cancelReason
    }).then(function(response) {
      c.data.cancelling = false;
      if (response.data.success) {
        // Update local booking status
        var b = c.data.bookings.find(function(b) { return b.sys_id === c.cancelTarget.sys_id; });
        if (b) { b.status = 'cancelled'; }
        c.closeCancelModal();
        c.applyFilters();
      } else {
        alert(response.data.message || 'Failed to cancel booking.');
        c.data.cancelling = false;
      }
    });
  };

  // ==================== HELPERS ====================
  c.countByStatus = function(status) {
    return (c.data.bookings || []).filter(function(b) { return b.status === status; }).length;
  };

  c.getStatusBadge = function(status) {
    return { 'pending': 'badge-pending', 'approved': 'badge-approved', 'rejected': 'badge-rejected', 'cancelled': 'badge-cancelled', 'completed': 'badge-completed' }[status] || 'badge-cancelled';
  };

  c.getStatusLabel = function(status) {
    return { 'pending': 'Pending Approval', 'approved': 'Approved', 'rejected': 'Rejected', 'cancelled': 'Cancelled', 'completed': 'Completed' }[status] || status;
  };

  c.getIconBg = function(status) {
    return 'icon-bg-' + (status || 'cancelled');
  };

  c.getHallIcon = function(type) {
    return { 'indoor_court': '🏀', 'outdoor_ground': '⚽', 'swimming_pool': '🏊', 'gymnasium': '💪', 'multipurpose': '🏟️' }[type] || '🏃';
  };

  c.formatDate = function(d) {
    if (!d) return '';
    var date = new Date(d);
    return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  };

  c.formatTime = function(t) {
    if (!t) return '';
    var parts = t.split(':');
    var h = parseInt(parts[0], 10);
    var m = parts[1];
    var ampm = h < 12 ? 'AM' : 'PM';
    h = h % 12 || 12;
    return h + ':' + m + ' ' + ampm;
  };

  c.formatDateTime = function(dt) {
    if (!dt) return '';
    return new Date(dt).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  c.truncate = function(str, len) {
    if (!str) return '';
    return str.length > len ? str.substring(0, len) + '...' : str;
  };

  c.init();
}
