/**
 * ============================================================
 * CLIENT SCRIPT: Booking Form Validation
 * Table:  x_snc_sphall_booking
 * Type:   onSubmit
 * Description: Client-side validation before form submit.
 *              Validates times, dates, and required fields.
 * ============================================================
 */
function onSubmit() {
  'use strict';

  var hallId      = g_form.getValue('sports_hall');
  var bookingDate = g_form.getValue('booking_date');
  var startTime   = g_form.getValue('start_time');
  var endTime     = g_form.getValue('end_time');
  var purpose     = g_form.getValue('purpose');

  // ---- Validate Hall selected ----
  if (!hallId) {
    g_form.addErrorMessage('Please select a sports hall.');
    return false;
  }

  // ---- Validate Booking Date ----
  if (!bookingDate) {
    g_form.addErrorMessage('Please select a booking date.');
    return false;
  }

  // Check date is not in the past
  var today = new Date();
  today.setHours(0, 0, 0, 0);
  var bDate = new Date(bookingDate);
  if (bDate < today) {
    g_form.addErrorMessage('Booking date cannot be in the past.');
    return false;
  }

  // Check date is not more than 90 days ahead
  var maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + 90);
  if (bDate > maxDate) {
    g_form.addErrorMessage('Bookings cannot be made more than 90 days in advance.');
    return false;
  }

  // ---- Validate Times ----
  if (!startTime) {
    g_form.addErrorMessage('Please select a start time.');
    return false;
  }

  if (!endTime) {
    g_form.addErrorMessage('Please select an end time.');
    return false;
  }

  if (endTime <= startTime) {
    g_form.addErrorMessage('End time must be after start time. Please correct the times.');
    return false;
  }

  // Minimum 1 hour
  var startH = parseInt(startTime.split(':')[0], 10);
  var endH   = parseInt(endTime.split(':')[0], 10);
  if ((endH - startH) < 1) {
    g_form.addErrorMessage('Minimum booking duration is 1 hour.');
    return false;
  }

  // ---- Validate Purpose ----
  if (!purpose || purpose.trim().length < 10) {
    g_form.addErrorMessage('Please provide a purpose with at least 10 characters.');
    return false;
  }

  return true; // Allow form submit
}
