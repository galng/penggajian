import 'package:penggajian/models/employee.dart';

class AttendanceModel {
  final int id;
  final int employeeId;
  final EmployeeModel? employee;
  final String? tanggal;
  final String? checkIn;
  final String? checkOut;
  final String? status;
  final bool isMealAllowance;
  final double mealAllowanceAmount;
  final double transportAllowance;
  final String? keterangan;

  AttendanceModel({
    required this.id,
    required this.employeeId,
    this.employee,
    this.tanggal,
    this.checkIn,
    this.checkOut,
    this.status,
    this.isMealAllowance = true,
    this.mealAllowanceAmount = 0,
    this.transportAllowance = 0,
    this.keterangan,
  });

  factory AttendanceModel.fromJson(Map<String, dynamic> json) {
    return AttendanceModel(
      id: json['id'] ?? 0,
      employeeId: json['employee_id'] ?? 0,
      employee: json['employee'] != null
          ? EmployeeModel.fromJson(json['employee'])
          : null,
      tanggal: json['tanggal'],
      checkIn: json['check_in'],
      checkOut: json['check_out'],
      status: json['status'] ?? 'hadir',
      isMealAllowance: json['is_meal_allowance'] == true || json['is_meal_allowance'] == 1,
      mealAllowanceAmount: _toDouble(json['meal_allowance_amount']),
      transportAllowance: _toDouble(json['transport_allowance']),
      keterangan: json['keterangan'],
    );
  }

  static double _toDouble(dynamic v) {
    if (v == null) return 0;
    if (v is double) return v;
    if (v is int) return v.toDouble();
    return double.tryParse(v.toString()) ?? 0;
  }

  Map<String, dynamic> toJson() => {
    'employee_id': employeeId,
    'tanggal': tanggal,
    'check_in': checkIn,
    'check_out': checkOut,
    'status': status,
    'is_meal_allowance': isMealAllowance,
    'meal_allowance_amount': mealAllowanceAmount,
    'transport_allowance': transportAllowance,
    'keterangan': keterangan,
  };
}
