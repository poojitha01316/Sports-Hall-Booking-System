/**
 * ============================================================
 * WIDGET: Hall Listing — Server Script
 * Widget ID: sphall_hall_listing
 * ============================================================
 */
(function() {
  'use strict';

  data.defaultImage = 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=800&q=80';

  // Hall type options for the filter dropdown
  data.hallTypes = [
    { value: 'indoor_court',   label: 'Indoor Court',    icon: '🏀' },
    { value: 'outdoor_ground', label: 'Outdoor Ground',  icon: '⚽' },
    { value: 'swimming_pool',  label: 'Swimming Pool',   icon: '🏊' },
    { value: 'gymnasium',      label: 'Gymnasium',       icon: '💪' },
    { value: 'multipurpose',   label: 'Multipurpose',    icon: '🏟️' }
  ];

  // Fetch all halls
  try {
    var hallGr = new GlideRecord('x_snc_sphall_hall');
    hallGr.addQuery('status', '!=', 'inactive');
    hallGr.orderBy('hall_name');
    hallGr.query();

    data.halls = [];
    while (hallGr.next()) {
      data.halls.push({
        sys_id:           hallGr.getUniqueValue(),
        hall_name:        hallGr.getDisplayValue('hall_name'),
        hall_type:        hallGr.getValue('hall_type'),
        capacity:         parseInt(hallGr.getValue('capacity'), 10) || 0,
        location:         hallGr.getDisplayValue('location'),
        description:      hallGr.getValue('description'),
        status:           hallGr.getValue('status'),
        image_url:        hallGr.getValue('image_url'),
        amenities:        hallGr.getValue('amenities'),
        hourly_rate:      parseFloat(hallGr.getValue('hourly_rate')) || 0,
        requires_approval: hallGr.getValue('requires_approval') === 'true'
      });
    }
  } catch (e) {
    data.halls = [];
    gs.error('SPHALL HallListing - halls query error: ' + e.message);
  }

  data.loading = false;

})();
