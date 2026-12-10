import 'package:penggajian/models/employee.dart';

class LoanModel {
  final int id;
  final int employeeId;
  final EmployeeModel? employee;
  final String? jenisPinjaman;
  final double totalPinjaman;
  final double angsuranPerbulan;
  final double? totalTerbayar;
  final int tenor;
  final int sisaAngsuran;
  final String? status;
  final String? keterangan;
  final String? keperluan;
  final double? saldoLimit;

  LoanModel({
    required this.id,
    required this.employeeId,
    this.employee,
    this.jenisPinjaman,
    this.totalPinjaman = 0,
    this.angsuranPerbulan = 0,
    this.totalTerbayar,
    this.tenor = 1,
    this.sisaAngsuran = 1,
    this.status,
    this.keterangan,
    this.keperluan,
    this.saldoLimit,
  });

  factory LoanModel.fromJson(Map<String, dynamic> json) {
    return LoanModel(
      id: json['id'] ?? 0,
      employeeId: json['employee_id'] ?? 0,
      employee: json['employee'] != null
          ? EmployeeModel.fromJson(json['employee'])
          : null,
      jenisPinjaman: json['jenis_pinjaman'],
      totalPinjaman: _toDouble(json['total_pinjaman']),
      angsuranPerbulan: _toDouble(json['angsuran_perbulan']),
      totalTerbayar: _toDouble(json['total_terbayar']),
      tenor: json['tenor'] ?? 1,
      sisaAngsuran: json['sisa_angsuran'] ?? json['tenor'] ?? 1,
      status: json['status'] ?? 'active',
      keterangan: json['keterangan'],
      keperluan: json['keperluan'],
      saldoLimit: _toDouble(json['saldo_limit']),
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
    'jenis_pinjaman': jenisPinjaman,
    'total_pinjaman': totalPinjaman,
    'angsuran_perbulan': angsuranPerbulan,
    'tenor': tenor,
    'sisa_angsuran': sisaAngsuran,
    'status': status,
    'keterangan': keterangan,
    'keperluan': keperluan,
  };
}