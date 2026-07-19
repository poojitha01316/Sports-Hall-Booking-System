/**
 * ============================================================
 * ATF SCRIPT: Booking Workflow — End-to-End Test
 * Application: x_snc_sphall
 * Description: Automated Test Framework script that simulates
 *              the full booking lifecycle:
 *              Create → Approve → Complete
 * ============================================================
 * To Run: ATF > Test Suites > SPHALL Full Booking Flow
 * ============================================================
 */

// ==================== STEP 1: Impersonate test user ====================
var testUserId = '';
(function createOrGetTestUser() {
  var userGr = new GlideRecord('sys_user');
  userGr.addQuery('user_name', 'atf_sphall_user');
  userGr.query();
  if (!userGr.next()) {
    userGr.initialize();
    userGr.setValue('user_name', 'atf_sphall_user');
    userGr.setValue('first_name', 'ATF');
    userGr.setValue('last_name', 'TestUser');
    userGr.setValue('email', 'atf_sphall_user@test.com');
    userGr.setValue('active', true);
    testUserId = userGr.insert();
    // Assign user role
    var roleGr = new GlideRecord('sys_user_has_role');
    roleGr.initialize();
    roleGr.setValue('user', testUserId);
    roleGr.setValue('role.name', 'x_snc_sphall_user');
    roleGr.insert();
  } else {
    testUserId = userGr.getUniqueValue();
  }
  atf_log('✅ Test user ready: ' + testUserId);
})();

// ==================== STEP 2: Create test hall if needed ====================
var testHallId = '';
(function createOrGetTestHall() {
  var hallGr = new GlideRecord('x_snc_sphall_hall');
  hallGr.addQuery('hall_name', 'ATF Test Basketball Court');
  hallGr.query();
  if (!hallGr.next()) {
    hallGr.initialize();
    hallGr.setValue('hall_name',      'ATF Test Basketball Court');
    hallGr.setValue('hall_type',      'indoor_court');
    hallGr.setValue('capacity',       30);
    hallGr.setValue('location',       'Test Block A');
    hallGr.setValue('status',         'active');
    hallGr.setValue('hourly_rate',    10);
    hallGr.setValue('requires_approval', true);
    testHallId = hallGr.insert();
  } else {
    testHallId = hallGr.getUniqueValue();
  }
  atf_log('✅ Test hall ready: ' + testHallId);
})();

// ==================== STEP 3: Create booking ====================
var bookingId = '';
var bookingNumber = '';
(function testCreateBooking() {
  var tomorrow = new GlideDate();
  tomorrow.addDays(1);

  var manager = new x_snc_sphall.BookingManager();
  var result = manager.createBooking({
    hall_sys_id:  testHallId,
    booking_date: tomorrow.getValue(),
    start_time:   '09:00:00',
    end_time:     '11:00:00',
    purpose:      'ATF automated test booking - do not delete',
    attendees:    5,
    requested_by: testUserId
  });

  atf_assert(result.success === true, 'createBooking should return success=true, got: ' + result.message);
  atf_assert(result.bookingNumber && result.bookingNumber.indexOf('SHB') === 0, 'bookingNumber should start with SHB, got: ' + result.bookingNumber);

  bookingNumber = result.bookingNumber;

  // Find the booking record
  var bookGr = new GlideRecord('x_snc_sphall_booking');
  bookGr.addQuery('number', bookingNumber);
  bookGr.query();
  atf_assert(bookGr.next(), 'Booking record should exist in database');
  atf_assert(bookGr.getValue('status') === 'pending', 'Initial status should be pending');

  bookingId = bookGr.getUniqueValue();
  atf_log('✅ Booking created: ' + bookingNumber + ' (' + bookingId + ')');
})();

// ==================== STEP 4: Test duplicate prevention ====================
(function testDuplicatePrevention() {
  var tomorrow = new GlideDate();
  tomorrow.addDays(1);

  var manager = new x_snc_sphall.BookingManager();
  var result = manager.createBooking({
    hall_sys_id:  testHallId,
    booking_date: tomorrow.getValue(),
    start_time:   '09:30:00', // Overlaps with the booking above (09:00-11:00)
    end_time:     '10:30:00',
    purpose:      'This should be blocked by overlap check - ATF',
    requested_by: testUserId
  });

  atf_assert(result.success === false, 'Duplicate booking should be rejected');
  atf_assert(result.message.toLowerCase().indexOf('overlap') > -1, 'Error message should mention overlap');
  atf_log('✅ Overlap prevention working');
})();

// ==================== STEP 5: Approve the booking ====================
(function testApproveBooking() {
  // Get admin/manager user
  var adminGr = new GlideRecord('sys_user');
  adminGr.addQuery('user_name', 'admin');
  adminGr.query();
  var adminId = '';
  if (adminGr.next()) { adminId = adminGr.getUniqueValue(); }

  // Temporarily elevate for testing
  gs.getSession().addRole('x_snc_sphall_admin');

  var manager = new x_snc_sphall.BookingManager();
  var result = manager.approveBooking(bookingId, adminId || gs.getUserID());

  atf_assert(result.success === true, 'approveBooking should succeed, got: ' + result.message);

  var bookGr = new GlideRecord('x_snc_sphall_booking');
  bookGr.get(bookingId);
  atf_assert(bookGr.getValue('status') === 'approved', 'Booking status should be approved after approval');
  atf_assert(bookGr.getValue('approved_by') !== '', 'approved_by should be set');

  atf_log('✅ Booking approved successfully');
})();

// ==================== STEP 6: Test cancellation within window ====================
(function testCancellationWindow() {
  // Create a new booking with start time far in future for cancellation test
  var futureDate = new GlideDate();
  futureDate.addDays(5);

  var manager = new x_snc_sphall.BookingManager();
  var result2 = manager.createBooking({
    hall_sys_id:  testHallId,
    booking_date: futureDate.getValue(),
    start_time:   '14:00:00',
    end_time:     '16:00:00',
    purpose:      'ATF cancellation test booking - will be cancelled',
    requested_by: testUserId
  });
  atf_assert(result2.success === true, 'Should be able to create second booking');

  var bookGr2 = new GlideRecord('x_snc_sphall_booking');
  bookGr2.addQuery('number', result2.bookingNumber);
  bookGr2.query();
  bookGr2.next();
  var bookingId2 = bookGr2.getUniqueValue();

  // Attempt cancellation (should succeed since start is 5 days away)
  var cancelResult = manager.cancelBooking(bookingId2, 'ATF test cancellation', testUserId);
  atf_assert(cancelResult.success === true, 'Cancellation should succeed: ' + cancelResult.message);

  bookGr2.get(bookingId2);
  atf_assert(bookGr2.getValue('status') === 'cancelled', 'Status should be cancelled');
  atf_log('✅ Cancellation working correctly');
})();

// ==================== STEP 7: Test slot release after cancellation ====================
(function testSlotRelease() {
  // After cancellation, a new booking in same slot should now be allowed
  var futureDate = new GlideDate();
  futureDate.addDays(5);

  var checker = new x_snc_sphall.SlotAvailabilityChecker();
  var hasConflict = checker.hasConflict(testHallId, futureDate.getValue(), '14:00:00', '16:00:00');
  atf_assert(hasConflict === false, 'Slot should be released after cancellation');
  atf_log('✅ Slot release working after cancellation');
})();

// ==================== STEP 8: Validate date restriction ====================
(function testPastDateValidation() {
  var yesterday = new GlideDate();
  yesterday.addDays(-1);

  var manager = new x_snc_sphall.BookingManager();
  var result = manager.createBooking({
    hall_sys_id:  testHallId,
    booking_date: yesterday.getValue(),
    start_time:   '10:00:00',
    end_time:     '12:00:00',
    purpose:      'ATF past date test - should be rejected',
    requested_by: testUserId
  });

  atf_assert(result.success === false, 'Past date booking should be rejected');
  atf_log('✅ Past date validation working');
})();

// ==================== STEP 9: Test 10-Minute Booking Reminder ====================
(function test10MinReminder() {
  var today = new GlideDate();
  var bookingStart = new GlideDateTime();
  bookingStart.addSeconds(540); // 9 minutes = 540 seconds

  var dateStr = today.getValue();
  var timeStr = bookingStart.toString().split(' ')[1];

  var bookingEnd = new GlideDateTime(bookingStart);
  bookingEnd.addSeconds(3600);
  var endTimeStr = bookingEnd.toString().split(' ')[1];

  var manager = new x_snc_sphall.BookingManager();
  var result = manager.createBooking({
    hall_sys_id:  testHallId,
    booking_date: dateStr,
    start_time:   timeStr,
    end_time:     endTimeStr,
    purpose:      'ATF 10m reminder test booking',
    requested_by: testUserId
  });

  atf_assert(result.success === true, 'Should create booking for reminder test, got: ' + result.message);

  var bookGr = new GlideRecord('x_snc_sphall_booking');
  bookGr.addQuery('purpose', 'ATF 10m reminder test booking');
  bookGr.query();
  atf_assert(bookGr.next(), 'Reminder test booking should exist');
  var testRemindBookingId = bookGr.getUniqueValue();

  gs.getSession().addRole('x_snc_sphall_admin');
  manager.approveBooking(testRemindBookingId, testUserId);

  var notifier = new x_snc_sphall.NotificationService();
  var now = new GlideDateTime();
  var checkGr = new GlideRecord('x_snc_sphall_booking');
  checkGr.get(testRemindBookingId);

  var diffSeconds = gs.dateDiff(now.getDisplayValue(), bookingStart.getDisplayValue(), true);
  atf_assert(diffSeconds > 0 && diffSeconds <= 600, 'Difference should be in 10-minute window, got: ' + diffSeconds);

  var success = notifier.sendNotification({
    type:       'booking_reminder_10m',
    booking_id: testRemindBookingId,
    recipient:  checkGr.getValue('requested_by')
  });

  atf_assert(success === true, 'Should successfully send 10-minute reminder');

  checkGr.setValue('reminder_10m_sent', true);
  checkGr.update();

  var notifGr = new GlideRecord('x_snc_sphall_notification');
  notifGr.addQuery('booking', testRemindBookingId);
  notifGr.addQuery('notification_type', 'booking_reminder_10m');
  notifGr.query();
  atf_assert(notifGr.next(), 'Notification log should be created for 10-minute reminder');

  atf_log('✅ 10-minute booking reminder test passes');
})();

// ==================== STEP 10: Cleanup test data ====================
(function cleanup() {
  // Delete all ATF test bookings
  var cleanGr = new GlideRecord('x_snc_sphall_booking');
  cleanGr.addQuery('purpose', 'CONTAINS', 'ATF');
  cleanGr.deleteMultiple();

  // Delete test hall
  var hallGr = new GlideRecord('x_snc_sphall_hall');
  hallGr.addQuery('hall_name', 'ATF Test Basketball Court');
  hallGr.deleteMultiple();

  atf_log('✅ Test data cleaned up');
})();

// ==================== TEST HELPERS ====================
function atf_assert(condition, message) {
  if (!condition) {
    gs.error('ATF ASSERTION FAILED: ' + message);
    throw new Error('ASSERTION FAILED: ' + message);
  }
}

function atf_log(message) {
  gs.info('SPHALL ATF: ' + message);
}

gs.info('SPHALL ATF: All test steps completed successfully! ✅');
