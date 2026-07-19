/**
 * ============================================================
 * CLIENT SCRIPT: Date Picker Restriction
 * Table:  x_snc_sphall_booking
 * Type:   onChange (booking_date field)
 * Description: Restricts the date picker to today → 90 days
 *              ahead and shows a warning for weekend bookings.
 * ============================================================
 */
function onChange(control, oldValue, newValue, isLoading) {
  'use strict';

  if (isLoading || !newValue) { return; }

  var selectedDate = new Date(newValue);
  var today        = new Date();
  today.setHours(0, 0, 0, 0);

  g_form.clearMessages();

  // ---- Past date check ----
  if (selectedDate < today) {
    g_form.addErrorMessage('Booking date cannot be in the past.');
    g_form.setValue('booking_date', '');
    return;
  }

  // ---- 90-day limit check ----
  var maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + 90);
  if (selectedDate > maxDate) {
    g_form.addErrorMessage('Cannot book more than 90 days in advance.');
    g_form.setValue('booking_date', '');
    return;
  }

  // ---- Weekend advisory ----
  var dayOfWeek = selectedDate.getDay();
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    g_form.addInfoMessage('ℹ️ You have selected a weekend date. Some facilities may have limited availability. Please confirm availability before booking.');
  }

  // ---- Show day name for clarity ----
  var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  g_form.addInfoMessage('Selected: ' + days[dayOfWeek] + ', ' + selectedDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }));
}
