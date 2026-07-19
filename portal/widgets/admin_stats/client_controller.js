/**
 * ============================================================
 * WIDGET: Admin Stats Dashboard — Client Controller
 * Widget ID: sphall_admin_stats
 * ============================================================
 */
function AdminStatsController($scope, $timeout) {
  'use strict';

  var c = this;
  var trendChart = null;
  var typeChart  = null;

  c.init = function() {
    if (!c.data.isAdmin) return;

    c.chartPeriod = '7';
    c.showRejectModal = false;
    c.rejectTarget  = null;
    c.rejectReason  = '';
    c.data.rejecting = false;

    $timeout(function() {
      c.initCharts();
    }, 300);
  };

  // ==================== CHARTS ====================
  c.initCharts = function() {
    c.initTrendChart();
    c.initTypeChart();
  };

  c.initTrendChart = function() {
    var ctx = document.getElementById('bookingTrendChart');
    if (!ctx) return;

    var labels = c.data.trendData ? c.data.trendData.labels : [];
    var values = c.data.trendData ? c.data.trendData.values : [];

    if (trendChart) { trendChart.destroy(); }

    trendChart = new Chart(ctx.getContext('2d'), {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Bookings',
          data: values,
          borderColor: '#1565C0',
          backgroundColor: 'rgba(21,101,192,0.08)',
          borderWidth: 3,
          pointRadius: 5,
          pointBackgroundColor: '#1565C0',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0D1B2A',
            titleColor: '#fff',
            bodyColor: 'rgba(255,255,255,0.8)',
            cornerRadius: 8,
            padding: 12
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: '#8A9BB5' },
            grid: { color: 'rgba(227,232,240,0.8)' }
          },
          x: {
            ticks: { color: '#8A9BB5' },
            grid: { display: false }
          }
        }
      }
    });
  };

  c.initTypeChart = function() {
    var ctx = document.getElementById('hallTypeChart');
    if (!ctx || !c.data.hallTypeData || !c.data.hallTypeData.length) return;

    if (typeChart) { typeChart.destroy(); }

    typeChart = new Chart(ctx.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: c.data.hallTypeData.map(function(d) { return d.label; }),
        datasets: [{
          data: c.data.hallTypeData.map(function(d) { return d.count; }),
          backgroundColor: c.data.hallTypeData.map(function(d) { return d.color; }),
          borderWidth: 3,
          borderColor: '#fff',
          hoverBorderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0D1B2A',
            titleColor: '#fff',
            bodyColor: 'rgba(255,255,255,0.8)',
            cornerRadius: 8,
            padding: 12
          }
        }
      }
    });
  };

  c.updateChart = function() {
    c.server.get({ action: 'getTrendData', period: c.chartPeriod }).then(function(r) {
      c.data.trendData = r.data.trendData;
      c.initTrendChart();
    });
  };

  // ==================== APPROVE ====================
  c.approveBooking = function(booking) {
    booking.actioning = true;
    c.server.get({ action: 'approveBooking', booking_id: booking.sys_id }).then(function(r) {
      booking.actioning = false;
      if (r.data.success) {
        c.data.pendingBookings = c.data.pendingBookings.filter(function(b) { return b.sys_id !== booking.sys_id; });
        c.data.stats.pendingApprovals = Math.max(0, c.data.stats.pendingApprovals - 1);
        c.data.stats.monthlyApproved++;
        c.data.recentBookings.unshift({ number: booking.number, hall_name: booking.hall_name, requested_by_name: booking.requested_by_name, booking_date: booking.booking_date, status: 'approved' });
      } else {
        alert(r.data.message || 'Failed to approve.');
      }
    });
  };

  // ==================== REJECT ====================
  c.openRejectModal = function(booking) {
    c.rejectTarget = booking;
    c.rejectReason = '';
    c.showRejectModal = true;
  };

  c.closeRejectModal = function() {
    c.showRejectModal = false;
    c.rejectTarget = null;
  };

  c.doReject = function() {
    if (!c.rejectReason) return;
    c.data.rejecting = true;
    c.rejectTarget.actioning = true;

    c.server.get({
      action: 'rejectBooking',
      booking_id: c.rejectTarget.sys_id,
      reason: c.rejectReason
    }).then(function(r) {
      c.data.rejecting = false;
      c.rejectTarget.actioning = false;
      if (r.data.success) {
        c.data.pendingBookings = c.data.pendingBookings.filter(function(b) { return b.sys_id !== c.rejectTarget.sys_id; });
        c.data.stats.pendingApprovals = Math.max(0, c.data.stats.pendingApprovals - 1);
        c.closeRejectModal();
      } else {
        alert(r.data.message || 'Failed to reject.');
      }
    });
  };

  c.refreshData = function() {
    c.server.update().then(function() {
      c.initCharts();
    });
  };

  // ==================== HELPERS ====================
  c.getHallIcon = function(type) {
    return { 'indoor_court': '🏀', 'outdoor_ground': '⚽', 'swimming_pool': '🏊', 'gymnasium': '💪', 'multipurpose': '🏟️' }[type] || '🏃';
  };

  c.getStatusIcon = function(s) {
    return { 'approved': '✅', 'rejected': '❌', 'pending': '⏳', 'cancelled': '🚫', 'completed': '🏁' }[s] || '📋';
  };

  c.getStatusIconClass = function(s) {
    return 'icon-bg-' + (s || 'pending');
  };

  c.getUtilizationColor = function(pct) {
    if (pct >= 80) return '#C62828';
    if (pct >= 50) return '#F57C00';
    return '#2E7D32';
  };

  c.formatDate = function(d) {
    if (!d) return '';
    return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  c.formatTime = function(t) {
    if (!t) return '';
    var h = parseInt(t.split(':')[0], 10);
    var m = t.split(':')[1];
    return (h % 12 || 12) + ':' + m + ' ' + (h < 12 ? 'AM' : 'PM');
  };

  c.truncate = function(s, l) { return s && s.length > l ? s.substring(0, l) + '...' : (s || ''); };

  c.init();
}
