import 'package:penggajian/models/user.dart';

class PermissionProvider {
  static bool hasPermission(UserModel? user, String permission) {
    if (user == null) return false;
    if (user.role == 'superadmin') return true;
    if (user.permissions == null) return false;
    return user.permissions!.contains(permission);
  }

  static bool isAdmin(UserModel? user) {
    return user?.role == 'admin' || user?.role == 'superadmin';
  }

  static bool isSuperAdmin(UserModel? user) {
    return user?.role == 'superadmin';
  }

  static const String viewEmployee = 'view-employee';
  static const String createEmployee = 'create-employee';
  static const String editEmployee = 'edit-employee';
  static const String deleteEmployee = 'delete-employee';
  static const String viewSalary = 'view-salary';
  static const String createSalary = 'create-salary';
  static const String editSalary = 'edit-salary';
  static const String deleteSalary = 'delete-salary';
  static const String viewPayroll = 'view-payroll';
  static const String processPayroll = 'process-payroll';
  static const String approvePayroll = 'approve-payroll';
  static const String verifyPayroll = 'verify-payroll';
  static const String viewAuditLog = 'view-audit-log';
  static const String manageSettings = 'manage-settings';
  static const String viewReport = 'view-report';
  static const String exportData = 'export-data';
  static const String importData = 'import-data';
}
