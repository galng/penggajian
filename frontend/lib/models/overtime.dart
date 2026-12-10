import 'package:penggajian/models/employee.dart';

class OvertimeModel {
  final int id;
  final int employeeId;
  final EmployeeModel? employee;
  final String? periode;
  final double totalJamLembur;
  final double gajiDiterima;
  final String? statusHari;
  final double upahPerjam;
  final double lemburUuJam1;
  final double lemburUuSelanjutnya;
  final double totalLemburUu;
  final double lemburHariKerja8jam;
  final double lemburHariKerja9jam;
  final double lemburHariKerja1012jam;
  final double lemburLuarHariKerja;
  final double totalLemburPerusahaan;
  final bool bonusMakan;
  final double bonusMakanAmount;
  final String? notes;

  OvertimeModel({
    required this.id,
    required this.employeeId,
    this.employee,
    this.periode,
    this.totalJamLembur = 0,
    this.gajiDiterima = 0,
    this.statusHari,
    this.upahPerjam = 0,
    this.lemburUuJam1 = 0,
    this.lemburUuSelanjutnya = 0,
    this.totalLemburUu = 0,
    this.lemburHariKerja8jam = 0,
    this.lemburHariKerja9jam = 0,
    this.lemburHariKerja1012jam = 0,
    this.lemburLuarHariKerja = 0,
    this.totalLemburPerusahaan = 0,
    this.bonusMakan = false,
    this.bonusMakanAmount = 0,
    this.notes,
  });

  factory OvertimeModel.fromJson(Map<String, dynamic> json) {
    return OvertimeModel(
      id: json['id'] ?? 0,
      employeeId: json['employee_id'] ?? 0,
      employee: json['employee'] != null
          ? EmployeeModel.fromJson(json['employee'])
          : null,
      periode: json['periode'],
      totalJamLembur: _toDouble(json['total_jam_lembur']),
      gajiDiterima: _toDouble(json['gaji_diterima']),
      statusHari: json['status_hari'],
      upahPerjam: _toDouble(json['upah_perjam']),
      lemburUuJam1: _toDouble(json['lembur_uu_jam1']),
      lemburUuSelanjutnya: _toDouble(json['lembur_uu_selanjutnya']),
      totalLemburUu: _toDouble(json['total_lembur_uu']),
      lemburHariKerja8jam: _toDouble(json['lembur_hari_kerja_8jam']),
      lemburHariKerja9jam: _toDouble(json['lembur_hari_kerja_9jam']),
      lemburHariKerja1012jam: _toDouble(json['lembur_hari_kerja_10_12jam']),
      lemburLuarHariKerja: _toDouble(json['lembur_luar_hari_kerja']),
      totalLemburPerusahaan: _toDouble(json['total_lembur_perusahaan']),
      bonusMakan: json['bonus_makan'] == true || json['bonus_makan'] == 1,
      bonusMakanAmount: _toDouble(json['bonus_makan_amount']),
      notes: json['notes'],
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
    'total_jam_lembur': totalJamLembur,
    'gaji_diterima': gajiDiterima,
    'status_hari': statusHari,
    'notes': notes,
  };
}
