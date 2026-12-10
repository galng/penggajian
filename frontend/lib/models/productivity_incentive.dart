import 'package:penggajian/models/employee.dart';

class ProductivityIncentiveModel {
  final int id;
  final int employeeId;
  final EmployeeModel? employee;
  final String? periode;
  final String? namaNasabah;
  final double plafond;
  final double fundAdm;
  final double pendAdm;
  final double persentaseRate;
  final double nilaiInsentif;
  final String? keterangan;

  ProductivityIncentiveModel({
    required this.id,
    required this.employeeId,
    this.employee,
    this.periode,
    this.namaNasabah,
    this.plafond = 0,
    this.fundAdm = 0,
    this.pendAdm = 0,
    this.persentaseRate = 0,
    this.nilaiInsentif = 0,
    this.keterangan,
  });

  factory ProductivityIncentiveModel.fromJson(Map<String, dynamic> json) {
    return ProductivityIncentiveModel(
      id: json['id'] ?? 0,
      employeeId: json['employee_id'] ?? 0,
      employee: json['employee'] != null
          ? EmployeeModel.fromJson(json['employee'])
          : null,
      periode: json['periode'],
      namaNasabah: json['nama_nasabah'],
      plafond: _toDouble(json['plafond']),
      fundAdm: _toDouble(json['fund_adm']),
      pendAdm: _toDouble(json['pend_adm']),
      persentaseRate: _toDouble(json['persentase_rate']),
      nilaiInsentif: _toDouble(json['nilai_insentif']),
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
    'periode': periode,
    'nama_nasabah': namaNasabah,
    'plafond': plafond,
    'fund_adm': fundAdm,
    'pend_adm': pendAdm,
    'persentase_rate': persentaseRate,
    'nilai_insentif': nilaiInsentif,
    'keterangan': keterangan,
  };
}