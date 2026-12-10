import 'package:penggajian/models/employee.dart';

class Pph21Model {
  final int id;
  final int employeeId;
  final EmployeeModel? employee;
  final String? periode;
  final String? metode;
  final double gajiBruto;
  final double tunjJabatan;
  final double tunjMakan;
  final double tunjJhtPerusahaan;
  final double thr;
  final double iuranPensiunJht;
  final String? ptkpStatus;
  final int jumlahAnak;
  final double biayaJabatan;
  final double penghasilanNettoBulan;
  final double penghasilanNettoSetahun;
  final double ptkp;
  final double pkp;
  final double pphLapisan1;
  final double pphLapisan2;
  final double pphLapisan3;
  final double pphLapisan4;
  final double pphLapisan5;
  final double totalPphTerutang;
  final double pphPerbulan;

  Pph21Model({
    required this.id,
    required this.employeeId,
    this.employee,
    this.periode,
    this.metode,
    this.gajiBruto = 0,
    this.tunjJabatan = 0,
    this.tunjMakan = 0,
    this.tunjJhtPerusahaan = 0,
    this.thr = 0,
    this.iuranPensiunJht = 0,
    this.ptkpStatus,
    this.jumlahAnak = 0,
    this.biayaJabatan = 0,
    this.penghasilanNettoBulan = 0,
    this.penghasilanNettoSetahun = 0,
    this.ptkp = 0,
    this.pkp = 0,
    this.pphLapisan1 = 0,
    this.pphLapisan2 = 0,
    this.pphLapisan3 = 0,
    this.pphLapisan4 = 0,
    this.pphLapisan5 = 0,
    this.totalPphTerutang = 0,
    this.pphPerbulan = 0,
  });

  factory Pph21Model.fromJson(Map<String, dynamic> json) {
    return Pph21Model(
      id: json['id'] ?? 0,
      employeeId: json['employee_id'] ?? 0,
      employee: json['employee'] != null
          ? EmployeeModel.fromJson(json['employee'])
          : null,
      periode: json['periode'],
      metode: json['metode'],
      gajiBruto: _toDouble(json['gaji_bruto']),
      tunjJabatan: _toDouble(json['tunj_jabatan']),
      tunjMakan: _toDouble(json['tunj_makan']),
      tunjJhtPerusahaan: _toDouble(json['tunj_jht_perusahaan']),
      thr: _toDouble(json['thr']),
      iuranPensiunJht: _toDouble(json['iuran_pensiun_jht']),
      ptkpStatus: json['ptkp_status'],
      jumlahAnak: json['jumlah_anak'] ?? 0,
      biayaJabatan: _toDouble(json['biaya_jabatan']),
      penghasilanNettoBulan: _toDouble(json['penghasilan_netto_bulan']),
      penghasilanNettoSetahun: _toDouble(json['penghasilan_netto_setahun']),
      ptkp: _toDouble(json['ptkp']),
      pkp: _toDouble(json['pkp']),
      pphLapisan1: _toDouble(json['pph_lapisan_1']),
      pphLapisan2: _toDouble(json['pph_lapisan_2']),
      pphLapisan3: _toDouble(json['pph_lapisan_3']),
      pphLapisan4: _toDouble(json['pph_lapisan_4']),
      pphLapisan5: _toDouble(json['pph_lapisan_5']),
      totalPphTerutang: _toDouble(json['total_pph_terutang']),
      pphPerbulan: _toDouble(json['pph_perbulan']),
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
    'metode': metode,
    'gaji_bruto': gajiBruto,
    'tunj_jabatan': tunjJabatan,
    'tunj_makan': tunjMakan,
    'tunj_jht_perusahaan': tunjJhtPerusahaan,
    'thr': thr,
    'iuran_pensiun_jht': iuranPensiunJht,
    'ptkp_status': ptkpStatus,
    'jumlah_anak': jumlahAnak,
  };
}