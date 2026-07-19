/**
 * ============================================================
 * WIDGET: Hall Management — Client Controller
 * Widget ID: sphall_hall_management
 * ============================================================
 */
function HallManagementController($scope, $filter) {
  'use strict';

  var c = this;

  c.init = function() {
    c.search       = '';
    c.statusFilter = '';
    c.showForm     = false;
    c.editingHall  = null;
    c.data.saving  = false;
    c.data.saveSuccess = false;
    c.data.saveError   = false;
    c.resetForm();
  };

  // ==================== FORM ====================
  c.openForm = function(hall) {
    c.data.saveSuccess = false;
    c.data.saveError   = false;
    c.editingHall      = hall;

    if (hall) {
      // Edit mode — clone existing hall data
      c.form = {
        sys_id:           hall.sys_id,
        hall_name:        hall.hall_name,
        hall_type:        hall.hall_type,
        capacity:         hall.capacity,
        location:         hall.location,
        description:      hall.description,
        amenities:        hall.amenities,
        image_url:        hall.image_url,
        hourly_rate:      hall.hourly_rate,
        status:           hall.status,
        requires_approval: hall.requires_approval
      };
    } else {
      c.resetForm();
    }
    c.showForm = true;
  };

  c.closeForm = function() {
    c.showForm    = false;
    c.editingHall = null;
    c.resetForm();
  };

  c.resetForm = function() {
    c.form = {
      sys_id:           '',
      hall_name:        '',
      hall_type:        '',
      capacity:         null,
      location:         '',
      description:      '',
      amenities:        '',
      image_url:        '',
      hourly_rate:      0,
      status:           'active',
      requires_approval: true
    };
  };

  // ==================== SAVE ====================
  c.saveHall = function() {
    if (c.data.saving) { return; }
    c.data.saving    = true;
    c.data.saveError = false;

    c.server.get({
      action:           'saveHall',
      sys_id:           c.form.sys_id,
      hall_name:        c.form.hall_name,
      hall_type:        c.form.hall_type,
      capacity:         c.form.capacity,
      location:         c.form.location,
      description:      c.form.description,
      amenities:        c.form.amenities,
      image_url:        c.form.image_url,
      hourly_rate:      c.form.hourly_rate,
      status:           c.form.status,
      requires_approval: c.form.requires_approval
    }).then(function(r) {
      c.data.saving = false;

      if (r.data.success) {
        c.data.saveSuccess  = true;
        c.data.savedHallName = c.form.hall_name;

        if (c.editingHall) {
          // Update local data
          var idx = c.data.halls.findIndex(function(h) { return h.sys_id === c.form.sys_id; });
          if (idx > -1) {
            angular.extend(c.data.halls[idx], c.form);
          }
        } else {
          // Add new hall to list
          var newHall = angular.copy(c.form);
          newHall.sys_id = r.data.sys_id;
          c.data.halls.push(newHall);
        }

        c.closeForm();
      } else {
        c.data.saveError   = true;
        c.data.errorMessage = r.data.message || 'Failed to save hall.';
      }
    }).catch(function() {
      c.data.saving       = false;
      c.data.saveError    = true;
      c.data.errorMessage = 'Network error. Please try again.';
    });
  };

  // ==================== TOGGLE STATUS ====================
  c.toggleStatus = function(hall) {
    var newStatus = hall.status === 'active' ? 'inactive' : 'active';
    var label = newStatus === 'active' ? 'activate' : 'deactivate';

    if (!confirm('Are you sure you want to ' + label + ' "' + hall.hall_name + '"?')) { return; }

    c.server.get({
      action:    'updateStatus',
      sys_id:    hall.sys_id,
      status:    newStatus
    }).then(function(r) {
      if (r.data.success) {
        hall.status = newStatus;
      } else {
        alert(r.data.message || 'Failed to update status.');
      }
    });
  };

  // ==================== FILTERING ====================
  c.filteredHalls = function() {
    return (c.data.halls || []).filter(function(h) {
      var matchSearch = !c.search || (
        h.hall_name.toLowerCase().indexOf(c.search.toLowerCase()) > -1 ||
        (h.location && h.location.toLowerCase().indexOf(c.search.toLowerCase()) > -1)
      );
      var matchStatus = !c.statusFilter || h.status === c.statusFilter;
      return matchSearch && matchStatus;
    });
  };

  // ==================== HELPERS ====================
  c.getStatusBadge = function(s) {
    return { 'active': 'badge-available', 'maintenance': 'badge-maintenance', 'inactive': 'badge-cancelled' }[s] || 'badge-cancelled';
  };

  c.getStatusLabel = function(s) {
    return { 'active': 'Active', 'maintenance': 'Maintenance', 'inactive': 'Inactive' }[s] || s;
  };

  c.getHallIcon = function(t) {
    return { 'indoor_court': '🏀', 'outdoor_ground': '⚽', 'swimming_pool': '🏊', 'gymnasium': '💪', 'multipurpose': '🏟️' }[t] || '🏃';
  };

  c.getHallTypeLabel = function(t) {
    return { 'indoor_court': 'Indoor Court', 'outdoor_ground': 'Outdoor', 'swimming_pool': 'Swimming Pool', 'gymnasium': 'Gymnasium', 'multipurpose': 'Multipurpose' }[t] || t;
  };

  c.init();
}
