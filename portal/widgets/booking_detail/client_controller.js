/**
 * ============================================================
 * WIDGET: Booking Detail — Client Controller
 * Widget ID: sphall_booking_detail
 * ============================================================
 */
function BookingDetailController($scope) {
  'use strict';

  var c = this;

  c.init = function() {
    c.showCancelModal = false;
    c.showRejectModal = false;
    c.cancelReason    = '';
    c.rejectReason    = '';
    c.data.defaultImage = 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=800&q=80';

    if (c.data.booking) { c.buildTimeline(); }
  };

  // ==================== STATUS TIMELINE ====================
  c.buildTimeline = function() {
    var status  = c.data.booking.status;
    var b       = c.data.booking;
    var allSteps = [
      { key: 'submitted', icon: '📝', label: 'Submitted',  date: b.requested_on },
      { key: 'pending',   icon: '⏳', label: 'Pending',    date: b.requested_on },
      { key: 'approved',  icon: '✅', label: 'Approved',   date: b.approval_date },
      { key: 'completed', icon: '🏅', label: 'Completed',  date: null }
    ];

    var statusOrder = { submitted: 0, pending: 1, approved: 2, completed: 3 };

    if (status === 'rejected') {
      allSteps = [
        { key: 'submitted', icon: '📝', label: 'Submitted',  date: b.requested_on },
        { key: 'pending',   icon: '⏳', label: 'Pending',    date: b.requested_on },
        { key: 'rejected',  icon: '❌', label: 'Rejected',   date: b.approval_date, skipped: true }
      ];
    } else if (status === 'cancelled') {
      allSteps = [
        { key: 'submitted',  icon: '📝', label: 'Submitted',  date: b.requested_on },
        { key: 'cancelled',  icon: '🚫', label: 'Cancelled',  date: null, skipped: true }
      ];
    }

    c.timelineSteps = allSteps.map(function(step) {
      var currentOrder  = statusOrder[status] || 0;
      var stepOrder     = statusOrder[step.key] || 0;
      return {
        icon:    step.icon,
        label:   step.label,
        date:    step.date,
        done:    !step.skipped && stepOrder < currentOrder,
        active:  step.key === status || (status === 'approved' && step.key === 'approved'),
        skipped: step.skipped === true
      };
    });
  };

  // ==================== DURATION ====================
  c.duration = function() {
    if (!c.data.booking) { return 0; }
    var s = c.data.booking.start_time;
    var e = c.data.booking.end_time;
    if (!s || !e) { return 0; }
    return parseInt(e.split(':')[0], 10) - parseInt(s.split(':')[0], 10);
  };

  c.estimatedCost = function() {
    var hours = c.duration();
    var rate  = parseFloat(c.data.booking.hourly_rate) || 0;
    return (hours * rate).toFixed(2);
  };

  // ==================== CANCEL ====================
  c.cancelBooking = function() {
    if (!c.cancelReason || c.cancelReason.length < 5) { return; }

    c.server.get({
      action:   'cancelBooking',
      sys_id:   c.data.booking.sys_id,
      reason:   c.cancelReason
    }).then(function(r) {
      if (r.data.success) {
        c.data.booking.status     = 'cancelled';
        c.data.booking.canCancel  = false;
        c.data.booking.cancellation_reason = c.cancelReason;
        c.showCancelModal = false;
        c.buildTimeline();
      } else {
        alert(r.data.message || 'Could not cancel booking.');
      }
    });
  };

  // ==================== APPROVE ====================
  c.approveBooking = function() {
    if (!confirm('Approve booking ' + c.data.booking.number + '?')) { return; }

    c.server.get({
      action: 'approveBooking',
      sys_id: c.data.booking.sys_id
    }).then(function(r) {
      if (r.data.success) {
        c.data.booking.status      = 'approved';
        c.data.booking.approved_by_name = r.data.approver;
        c.data.booking.approval_date    = r.data.approval_date;
        c.buildTimeline();
      } else {
        alert(r.data.message || 'Could not approve booking.');
      }
    });
  };

  // ==================== REJECT ====================
  c.rejectBooking = function() {
    if (!c.rejectReason || c.rejectReason.length < 5) { return; }

    c.server.get({
      action: 'rejectBooking',
      sys_id: c.data.booking.sys_id,
      reason: c.rejectReason
    }).then(function(r) {
      if (r.data.success) {
        c.data.booking.status           = 'rejected';
        c.data.booking.rejection_reason = c.rejectReason;
        c.showRejectModal = false;
        c.buildTimeline();
      } else {
        alert(r.data.message || 'Could not reject booking.');
      }
    });
  };

  // ==================== HELPERS ====================
  c.getStatusBadge = function(s) {
    return { 'pending': 'badge-pending', 'approved': 'badge-approved', 'rejected': 'badge-rejected', 'cancelled': 'badge-cancelled', 'completed': 'badge-completed' }[s] || '';
  };

  c.getStatusLabel = function(s) {
    return { 'pending': 'Pending Approval', 'approved': 'Approved', 'rejected': 'Rejected', 'cancelled': 'Cancelled', 'completed': 'Completed' }[s] || s;
  };

  c.formatDate = function(d) {
    if (!d) { return '—'; }
    return new Date(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  c.formatDateTime = function(dt) {
    if (!dt) { return '—'; }
    return new Date(dt).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  c.formatTime = function(t) {
    if (!t) { return ''; }
    var h = parseInt(t.split(':')[0], 10);
    var m = t.split(':')[1];
    return (h % 12 || 12) + ':' + m + ' ' + (h < 12 ? 'AM' : 'PM');
  };

  c.init();
}
