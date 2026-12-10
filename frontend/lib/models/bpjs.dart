import 'package:penggajian/models/employee.dart';

class BpjsModel {
  final int id;
  final int employeeId;
  final EmployeeModel? employee;
  final String? periode;
  final double upahSebulan;
  final double jhtPerusahaan;
  final double jkkJkmPerusahaan;
  final double jpPerusahaan;
  final double jpkPerusahaan;
  final double jpPegawai;
  final double jhtPegawai;
  final double totalTunjangan;
  final double totalIuran;

  BpjsModel({
    required this.id,
    required this.employeeId,
    this.employee,
    this.periode,
    this.upahSebulan = 0,
    this.jhtPerusahaan = 0,
    this.jkkJkmPerusahaan = 0,
    this.jpPerusahaan = 0,
    this.jpkPerusahaan = 0,
    this.jpPegawai = 0,
    this.jhtPegawai = 0,
    this.totalTunjangan = 0,
    this.totalIuran = 0,
  });

  factory BpjsModel.fromJson(Map<String, dynamic> json) {
    return BpjsModel(
      id: json['id'] ?? 0,
      employeeId: json['employee_id'] ?? 0,
      employee: json['employee'] != null
          ? EmployeeModel.fromJson(json['employee'])
          : null,
      periode: json['periode'],
      upahSebulan: _toDouble(json['upah_sebulan']),
      jhtPerusahaan: _toDouble(json['jht_perusahaan']),
      jkkJkmPerusahaan: _toDouble(json['jkk_jkm_perusahaan']),
      jpPerusahaan: _toDouble(json['jp_perusahaan']),
      jpkPerusahaan: _toDouble(json['jpk_perusahaan']),
      jpPegawai: _toDouble(json['jp_pegawai']),
      jhtPegawai: _toDouble(json['jht_pegawai']),
      totalTunjangan: _toDouble(json['total_tunjangan']),
      totalIuran: _toDouble(json['total_iuran']),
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
    'upah_sebulan': upahSebulan,
  };
}
