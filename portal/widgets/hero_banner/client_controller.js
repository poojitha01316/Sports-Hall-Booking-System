/**
 * ============================================================
 * WIDGET: Hero Banner — Client Controller
 * Widget ID: sphall_hero_banner
 * ============================================================
 */
function HeroBannerController($scope, $location, $timeout, spUtil) {
  'use strict';

  var c = this;

  // ==================== INITIALIZATION ====================
  c.init = function() {
    c.data.loading = false;
    c.data.announcement = c.data.announcement || null;
    c.data.searchQuery = '';

    // Start counter animations after page loads
    $timeout(function() {
      c.animateCounters();
    }, 500);
  };

  // ==================== SEARCH ====================
  c.doSearch = function() {
    if (c.data.searchQuery && c.data.searchQuery.trim()) {
      $location.url('?id=sphall_hall_listing&search=' + encodeURIComponent(c.data.searchQuery.trim()));
    } else {
      $location.url('?id=sphall_hall_listing');
    }
  };

  c.onSearchKeypress = function(event) {
    if (event.keyCode === 13) {
      c.doSearch();
    }
  };

  c.applyQuickFilter = function(filterValue) {
    $location.url('?id=sphall_hall_listing&type=' + filterValue);
  };

  // ==================== HELPERS ====================
  c.getStatusBadge = function(status) {
    var map = {
      'active':      'badge-available',
      'maintenance': 'badge-maintenance',
      'inactive':    'badge-cancelled'
    };
    return map[status] || 'badge-cancelled';
  };

  c.getStatusLabel = function(status) {
    var map = {
      'active':      'Available',
      'maintenance': 'Maintenance',
      'inactive':    'Inactive'
    };
    return map[status] || status;
  };

  c.getHallTypeLabel = function(type) {
    var map = {
      'indoor_court':    '🏀 Indoor Court',
      'outdoor_ground':  '⚽ Outdoor Ground',
      'swimming_pool':   '🏊 Swimming Pool',
      'gymnasium':       '💪 Gymnasium',
      'multipurpose':    '🏟️ Multipurpose Hall'
    };
    return map[type] || type;
  };

  c.truncate = function(str, len) {
    if (!str) return '';
    return str.length > len ? str.substring(0, len) + '...' : str;
  };

  c.closeAnnouncement = function() {
    c.data.announcement = null;
  };

  // ==================== COUNTER ANIMATION ====================
  c.animateCounters = function() {
    var counters = document.querySelectorAll('.counter');
    counters.forEach(function(el) {
      var target = parseInt(el.getAttribute('data-target'), 10);
      var duration = 1500;
      var step = target / (duration / 16);
      var current = 0;

      var timer = setInterval(function() {
        current += step;
        if (current >= target) {
          current = target;
          clearInterval(timer);
        }
        el.textContent = Math.floor(current).toLocaleString();
      }, 16);
    });
  };

  // ==================== START ====================
  c.init();
}
