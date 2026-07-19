/**
 * ============================================================
 * WIDGET: Hall Management — Server Script
 * Widget ID: sphall_hall_management
 * ============================================================
 */
(function() {
  'use strict';

  // Security check — admin only
  data.isAdmin = gs.hasRole('x_snc_sphall_admin');
  if (!data.isAdmin) { return; }

  var action = input ? input.action : null;

  // ==================== SAVE HALL (Create or Update) ====================
  if (action === 'saveHall') {
    try {
      var hallGr = new GlideRecord('x_snc_sphall_hall');
      var isUpdate = input.sys_id && input.sys_id !== '';

      if (isUpdate) {
        if (!hallGr.get(input.sys_id)) {
          data.success = false;
          data.message = 'Hall not found.';
          return;
        }
      } else {
        hallGr.initialize();
      }

      hallGr.setValue('hall_name',        input.hall_name);
      hallGr.setValue('hall_type',        input.hall_type);
      hallGr.setValue('capacity',         parseInt(input.capacity, 10) || 0);
      hallGr.setValue('location',         input.location);
      hallGr.setValue('description',      input.description || '');
      hallGr.setValue('amenities',        input.amenities || '');
      hallGr.setValue('image_url',        input.image_url || '');
      hallGr.setValue('hourly_rate',      parseFloat(input.hourly_rate) || 0);
      hallGr.setValue('status',           input.status || 'active');
      hallGr.setValue('requires_approval', input.requires_approval === true || input.requires_approval === 'true');

      var resultId = isUpdate ? (hallGr.update() ? input.sys_id : null) : hallGr.insert();

      if (resultId) {
        data.success = true;
        data.sys_id  = resultId;
        data.message = isUpdate ? 'Hall updated successfully.' : 'Hall created successfully.';
        gs.info('SPHALL HallMgmt - ' + data.message + ' ID: ' + resultId);
      } else {
        data.success = false;
        data.message = 'Failed to save hall record.';
      }
    } catch (e) {
      data.success = false;
      data.message = 'Error: ' + e.message;
      gs.error('SPHALL HallMgmt.saveHall - ' + e.message);
    }
    return;
  }

  // ==================== UPDATE STATUS ====================
  if (action === 'updateStatus') {
    try {
      var hallGr2 = new GlideRecord('x_snc_sphall_hall');
      if (!hallGr2.get(input.sys_id)) {
        data.success = false; data.message = 'Hall not found.'; return;
      }
      hallGr2.setValue('status', input.status);
      hallGr2.update();
      data.success = true;
      data.message = 'Status updated to ' + input.status;
    } catch (e) {
      data.success = false;
      data.message = e.message;
    }
    return;
  }

  // ==================== INITIAL LOAD ====================
  data.hallTypes = [
    { value: 'indoor_court',   label: 'Indoor Court',    icon: '🏀' },
    { value: 'outdoor_ground', label: 'Outdoor Ground',  icon: '⚽' },
    { value: 'swimming_pool',  label: 'Swimming Pool',   icon: '🏊' },
    { value: 'gymnasium',      label: 'Gymnasium',       icon: '💪' },
    { value: 'multipurpose',   label: 'Multipurpose',    icon: '🏟️' }
  ];

  data.halls = [];
  var hallGr3 = new GlideRecord('x_snc_sphall_hall');
  hallGr3.orderBy('hall_name');
  hallGr3.query();

  while (hallGr3.next()) {
    data.halls.push({
      sys_id:            hallGr3.getUniqueValue(),
      hall_name:         hallGr3.getDisplayValue('hall_name'),
      hall_type:         hallGr3.getValue('hall_type'),
      capacity:          parseInt(hallGr3.getValue('capacity'), 10) || 0,
      location:          hallGr3.getDisplayValue('location'),
      description:       hallGr3.getValue('description') || '',
      amenities:         hallGr3.getValue('amenities') || '',
      image_url:         hallGr3.getValue('image_url') || '',
      hourly_rate:       parseFloat(hallGr3.getValue('hourly_rate')) || 0,
      status:            hallGr3.getValue('status'),
      requires_approval: hallGr3.getValue('requires_approval') === 'true'
    });
  }

})();
