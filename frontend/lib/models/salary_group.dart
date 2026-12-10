import 'package:penggajian/models/employee.dart';

class SalaryGroupModel {
  final int id;
  final int employeeId;
  final EmployeeModel? employee;
  final String? periode;
  final double gajiPokok;
  final double tunjFungsional;
  final double tunjKomunikasi;
  final double tunjStruktural;
  final double tunjJobdesc;
  final double tunjKendaraan;
  final double tunjPendidikan;
  final double tunjMasakerja;
  final double tunjInsentif;
  final double tunjMakan;
  final double tunjPph;
  final double tunjJamsostek;
  final double potAngsuran;
  final double potPph;
  final double potBpjs;
  final double bpjsPegawai;
  final double totalBruto;
  final double totalPotongan;
  final double takeHomePay;
  final String? status;
  final String? notes;

  SalaryGroupModel({
    required this.id,
    required this.employeeId,
    this.employee,
    this.periode,
    this.gajiPokok = 0,
    this.tunjFungsional = 0,
    this.tunjKomunikasi = 0,
    this.tunjStruktural = 0,
    this.tunjJobdesc = 0,
    this.tunjKendaraan = 0,
    this.tunjPendidikan = 0,
    this.tunjMasakerja = 0,
    this.tunjInsentif = 0,
    this.tunjMakan = 0,
    this.tunjPph = 0,
    this.tunjJamsostek = 0,
    this.potAngsuran = 0,
    this.potPph = 0,
    this.potBpjs = 0,
    this.bpjsPegawai = 0,
    this.totalBruto = 0,
    this.totalPotongan = 0,
    this.takeHomePay = 0,
    this.status,
    this.notes,
  });

  factory SalaryGroupModel.fromJson(Map<String, dynamic> json) {
    return SalaryGroupModel(
      id: json['id'] ?? 0,
      employeeId: json['employee_id'] ?? 0,
      employee: json['employee'] != null
          ? EmployeeModel.fromJson(json['employee'])
          : null,
      periode: json['periode'],
      gajiPokok: _toDouble(json['gaji_pokok']),
      tunjFungsional: _toDouble(json['tunj_fungsional']),
      tunjKomunikasi: _toDouble(json['tunj_komunikasi']),
      tunjStruktural: _toDouble(json['tunj_struktural']),
      tunjJobdesc: _toDouble(json['tunj_jobdesc']),
      tunjKendaraan: _toDouble(json['tunj_kendaraan']),
      tunjPendidikan: _toDouble(json['tunj_pendidikan']),
      tunjMasakerja: _toDouble(json['tunj_masakerja']),
      tunjInsentif: _toDouble(json['tunj_insentif']),
      tunjMakan: _toDouble(json['tunj_makan']),
      tunjPph: _toDouble(json['tunj_pph']),
      tunjJamsostek: _toDouble(json['tunj_jamsostek']),
      potAngsuran: _toDouble(json['pot_angsuran']),
      potPph: _toDouble(json['pot_pph']),
      potBpjs: _toDouble(json['pot_bpjs']),
      bpjsPegawai: _toDouble(json['bpjs_pegawai']),
      totalBruto: _toDouble(json['total_bruto']),
      totalPotongan: _toDouble(json['total_potongan']),
      takeHomePay: _toDouble(json['take_home_pay'] ?? json['gaji_bersih']),
      status: json['status'],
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
    'gaji_pokok': gajiPokok,
    'tunj_fungsional': tunjFungsional,
    'tunj_komunikasi': tunjKomunikasi,
    'tunj_struktural': tunjStruktural,
    'tunj_jobdesc': tunjJobdesc,
    'tunj_kendaraan': tunjKendaraan,
    'tunj_pendidikan': tunjPendidikan,
    'tunj_masakerja': tunjMasakerja,
    'tunj_insentif': tunjInsentif,
    'tunj_makan': tunjMakan,
    'tunj_pph': tunjPph,
    'tunj_jamsostek': tunjJamsostek,
    'pot_angsuran': potAngsuran,
    'pot_pph': potPph,
    'pot_bpjs': potBpjs,
    'bpjs_pegawai': bpjsPegawai,
    'notes': notes,
  };
}