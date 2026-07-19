/**
 * ============================================================
 * WIDGET: Hall Listing — Client Controller
 * Widget ID: sphall_hall_listing
 * ============================================================
 */
function HallListingController($scope, $location) {
  'use strict';

  var c = this;

  var PAGE_SIZE = 6;

  // ==================== INITIALIZATION ====================
  c.init = function() {
    c.filters = {
      search:  $location.search().search  || '',
      type:    $location.search().type    || '',
      status:  $location.search().status  || '',
      sort:    'name'
    };

    c.currentPage = 1;
    c.filteredHalls = [];
    c.pagedHalls = [];

    // Pre-process amenities from comma string
    if (c.data.halls) {
      c.data.halls.forEach(function(hall) {
        hall.amenitiesList = hall.amenities
          ? hall.amenities.split(',').map(function(a) { return a.trim(); }).filter(Boolean)
          : [];
      });
    }

    c.applyFilters();
  };

  // ==================== FILTER LOGIC ====================
  c.applyFilters = function() {
    var halls = c.data.halls || [];
    var f = c.filters;

    // Text search
    if (f.search) {
      var q = f.search.toLowerCase();
      halls = halls.filter(function(h) {
        return h.hall_name.toLowerCase().indexOf(q) > -1 ||
               (h.location && h.location.toLowerCase().indexOf(q) > -1) ||
               (h.hall_type && h.hall_type.toLowerCase().indexOf(q) > -1);
      });
    }

    // Type filter
    if (f.type) {
      halls = halls.filter(function(h) { return h.hall_type === f.type; });
    }

    // Status filter
    if (f.status) {
      halls = halls.filter(function(h) { return h.status === f.status; });
    }

    // Sort
    halls = halls.sort(function(a, b) {
      switch (f.sort) {
        case 'name':          return a.hall_name.localeCompare(b.hall_name);
        case 'capacity_asc':  return a.capacity - b.capacity;
        case 'capacity_desc': return b.capacity - a.capacity;
        case 'rate_asc':      return a.hourly_rate - b.hourly_rate;
        case 'rate_desc':     return b.hourly_rate - a.hourly_rate;
        default:              return 0;
      }
    });

    c.filteredHalls = halls;
    c.currentPage = 1;
    c.updatePagination();
  };

  // ==================== PAGINATION ====================
  c.updatePagination = function() {
    c.totalPages = Math.ceil(c.filteredHalls.length / PAGE_SIZE);
    c.pageRange = [];
    for (var i = 1; i <= c.totalPages; i++) { c.pageRange.push(i); }
    c.slicePage();
  };

  c.slicePage = function() {
    var start = (c.currentPage - 1) * PAGE_SIZE;
    c.pagedHalls = c.filteredHalls.slice(start, start + PAGE_SIZE);
  };

  c.goToPage = function(page) {
    c.currentPage = page;
    c.slicePage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  c.prevPage = function() { if (c.currentPage > 1) c.goToPage(c.currentPage - 1); };
  c.nextPage = function() { if (c.currentPage < c.totalPages) c.goToPage(c.currentPage + 1); };

  // ==================== FILTER HELPERS ====================
  c.setTypeFilter = function(type) {
    c.filters.type = type;
    c.applyFilters();
  };

  c.clearSearch = function() {
    c.filters.search = '';
    c.applyFilters();
  };

  c.resetFilters = function() {
    c.filters = { search: '', type: '', status: '', sort: 'name' };
    c.applyFilters();
  };

  // ==================== DISPLAY HELPERS ====================
  c.getStatusBadge = function(status) {
    return { 'active': 'badge-available', 'maintenance': 'badge-maintenance', 'inactive': 'badge-cancelled' }[status] || 'badge-cancelled';
  };

  c.getStatusLabel = function(status) {
    return { 'active': 'Available', 'maintenance': 'Maintenance', 'inactive': 'Inactive' }[status] || status;
  };

  c.getHallTypeLabel = function(type) {
    return { 'indoor_court': 'Indoor Court', 'outdoor_ground': 'Outdoor Ground', 'swimming_pool': 'Swimming Pool', 'gymnasium': 'Gymnasium', 'multipurpose': 'Multipurpose' }[type] || type;
  };

  c.getHallTypeIcon = function(type) {
    return { 'indoor_court': '🏀', 'outdoor_ground': '⚽', 'swimming_pool': '🏊', 'gymnasium': '💪', 'multipurpose': '🏟️' }[type] || '🏃';
  };

  c.truncate = function(str, len) {
    if (!str) return '';
    return str.length > len ? str.substring(0, len) + '...' : str;
  };

  c.init();
}
