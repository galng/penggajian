import 'package:penggajian/models/employee.dart';

class IncentiveModel {
  final int id;
  final int employeeId;
  final EmployeeModel? employee;
  final String? periode;
  final String? namaNasabah;
  final double nominalDepo;
  final double persentaseRate;
  final String? tenor;
  final String? kelompok;
  final String? supervisor;
  final String? status;
  final double insentifDiterima;
  final String? keterangan;

  IncentiveModel({
    required this.id,
    required this.employeeId,
    this.employee,
    this.periode,
    this.namaNasabah,
    this.nominalDepo = 0,
    this.persentaseRate = 0,
    this.tenor,
    this.kelompok,
    this.supervisor,
    this.status,
    this.insentifDiterima = 0,
    this.keterangan,
  });

  factory IncentiveModel.fromJson(Map<String, dynamic> json) {
    return IncentiveModel(
      id: json['id'] ?? 0,
      employeeId: json['employee_id'] ?? 0,
      employee: json['employee'] != null
          ? EmployeeModel.fromJson(json['employee'])
          : null,
      periode: json['periode'],
      namaNasabah: json['nama_nasabah'],
      nominalDepo: _toDouble(json['nominal_depo']),
      persentaseRate: _toDouble(json['persentase_rate']),
      tenor: json['tenor'],
      kelompok: json['kelompok'],
      supervisor: json['supervisor'],
      status: json['status'],
      insentifDiterima: _toDouble(json['insentif_diterima']),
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
    'nominal_depo': nominalDepo,
    'persentase_rate': persentaseRate,
    'tenor': tenor,
    'kelompok': kelompok,
    'supervisor': supervisor,
    'status': status,
    'keterangan': keterangan,
  };
}