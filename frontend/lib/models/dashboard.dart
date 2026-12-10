class DashboardModel {
  final int totalEmployees;
  final int employeesActive;
  final int employeesInactive;
  final int totalPayrollProcessed;
  final int paidCount;
  final double totalPendapatan;
  final double totalPotongan;
  final double totalTakeHomePay;
  final double totalGajiPokok;
  final double totalPphTerutang;
  final Map<String, int>? genderCount;
  final Map<String, int>? statusCount;
  final List<DashboardRecentPayroll>? recentPayrolls;

  DashboardModel({
    this.totalEmployees = 0,
    this.employeesActive = 0,
    this.employeesInactive = 0,
    this.totalPayrollProcessed = 0,
    this.paidCount = 0,
    this.totalPendapatan = 0,
    this.totalPotongan = 0,
    this.totalTakeHomePay = 0,
    this.totalGajiPokok = 0,
    this.totalPphTerutang = 0,
    this.genderCount,
    this.statusCount,
    this.recentPayrolls,
  });

  factory DashboardModel.fromJson(Map<String, dynamic> json) {
    return DashboardModel(
      totalEmployees: json['total_employees'] ?? 0,
      employeesActive: json['employees_active'] ?? 0,
      employeesInactive: json['employees_inactive'] ?? 0,
      totalPayrollProcessed: json['total_payroll_processed'] ?? 0,
      paidCount: json['paid_count'] ?? 0,
      totalPendapatan: _toDouble(json['total_pendapatan']),
      totalPotongan: _toDouble(json['total_potongan']),
      totalTakeHomePay: _toDouble(json['total_take_home_pay']),
      totalGajiPokok: _toDouble(json['total_gaji_pokok']),
      totalPphTerutang: _toDouble(json['total_pph_terutang']),
      genderCount: json['gender_count'] != null
          ? Map<String, int>.from(json['gender_count'])
          : null,
      statusCount: json['status_count'] != null
          ? Map<String, int>.from(json['status_count'])
          : null,
      recentPayrolls: json['recent_payrolls'] != null
          ? (json['recent_payrolls'] as List)
              .map((e) => DashboardRecentPayroll.fromJson(e))
              .toList()
          : null,
    );
  }

  static double _toDouble(dynamic v) {
    if (v == null) return 0;
    if (v is double) return v;
    if (v is int) return v.toDouble();
    return double.tryParse(v.toString()) ?? 0;
  }
}

class DashboardRecentPayroll {
  final int id;
  final String? nama;
  final String? nik;
  final double gajiBersih;
  final String? status;

  DashboardRecentPayroll({
    required this.id,
    this.nama,
    this.nik,
    this.gajiBersih = 0,
    this.status,
  });

  factory DashboardRecentPayroll.fromJson(Map<String, dynamic> json) {
    return DashboardRecentPayroll(
      id: json['id'] ?? 0,
      nama: json['nama'],
      nik: json['nik'],
      gajiBersih: _toDouble(json['gaji_bersih']),
      status: json['status'],
    );
  }

  static double _toDouble(dynamic v) {
    if (v == null) return 0;
    if (v is double) return v;
    if (v is int) return v.toDouble();
    return double.tryParse(v.toString()) ?? 0;
  }
}