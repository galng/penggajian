class PaySlipModel {
  final int? id;
  final int? employeeId;
  final String? periode;
  final double totalPendapatan;
  final double totalPotongan;
  final double gajiBersih;
  final PaySlipDetail? detailPendapatan;
  final PaySlipDetail? detailPotongan;

  PaySlipModel({
    this.id,
    this.employeeId,
    this.periode,
    this.totalPendapatan = 0,
    this.totalPotongan = 0,
    this.gajiBersih = 0,
    this.detailPendapatan,
    this.detailPotongan,
  });

  factory PaySlipModel.fromJson(Map<String, dynamic> json) {
    return PaySlipModel(
      id: json['id'],
      employeeId: json['employee_id'],
      periode: json['periode'],
      totalPendapatan: _toDouble(json['total_pendapatan']),
      totalPotongan: _toDouble(json['total_potongan']),
      gajiBersih: _toDouble(json['gaji_bersih'] ?? json['take_home_pay']),
      detailPendapatan: json['detail_pendapatan'] != null
          ? PaySlipDetail.fromJson(json['detail_pendapatan'])
          : null,
      detailPotongan: json['detail_potongan'] != null
          ? PaySlipDetail.fromJson(json['detail_potongan'])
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

class PaySlipDetail {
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
  final double totalBruto;
  final double tunjMakanAbsensi;
  final double transportAbsensi;
  final double insentifProduktivitas;
  final double insentifDeposito;
  final double lembur;
  final double bonusMakanLembur;
  final double potAngsuran;
  final double potPph;
  final double potBpjs;
  final double bpjsPegawai;
  final double pphPerbulan;
  final double angsuranPinjaman;
  final double angsuranReguler;
  final double angsuranQardhul;
  final double totalPotongan;
  final double pphLapisan1;
  final double pphLapisan2;
  final double pphLapisan3;
  final double pphLapisan4;
  final double totalPphTerutang;
  final double jhtPegawai;
  final double jpPegawai;

  PaySlipDetail({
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
    this.totalBruto = 0,
    this.tunjMakanAbsensi = 0,
    this.transportAbsensi = 0,
    this.insentifProduktivitas = 0,
    this.insentifDeposito = 0,
    this.lembur = 0,
    this.bonusMakanLembur = 0,
    this.potAngsuran = 0,
    this.potPph = 0,
    this.potBpjs = 0,
    this.bpjsPegawai = 0,
    this.pphPerbulan = 0,
    this.angsuranPinjaman = 0,
    this.angsuranReguler = 0,
    this.angsuranQardhul = 0,
    this.totalPotongan = 0,
    this.pphLapisan1 = 0,
    this.pphLapisan2 = 0,
    this.pphLapisan3 = 0,
    this.pphLapisan4 = 0,
    this.totalPphTerutang = 0,
    this.jhtPegawai = 0,
    this.jpPegawai = 0,
  });

  factory PaySlipDetail.fromJson(Map<String, dynamic> json) {
    return PaySlipDetail(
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
      totalBruto: _toDouble(json['total_bruto']),
      tunjMakanAbsensi: _toDouble(json['tunj_makan_absensi']),
      transportAbsensi: _toDouble(json['transport_absensi']),
      insentifProduktivitas: _toDouble(json['insentif_produktivitas']),
      insentifDeposito: _toDouble(json['insentif_deposito']),
      lembur: _toDouble(json['lembur']),
      bonusMakanLembur: _toDouble(json['bonus_makan_lembur']),
      potAngsuran: _toDouble(json['pot_angsuran']),
      potPph: _toDouble(json['pot_pph']),
      potBpjs: _toDouble(json['pot_bpjs']),
      bpjsPegawai: _toDouble(json['bpjs_pegawai']),
      pphPerbulan: _toDouble(json['pph_perbulan']),
      angsuranPinjaman: _toDouble(json['angsuran_pinjaman']),
      angsuranReguler: _toDouble(json['angsuran_reguler']),
      angsuranQardhul: _toDouble(json['angsuran_qardhul']),
      totalPotongan: _toDouble(json['total_potongan']),
      pphLapisan1: _toDouble(json['pph_lapisan_1']),
      pphLapisan2: _toDouble(json['pph_lapisan_2']),
      pphLapisan3: _toDouble(json['pph_lapisan_3']),
      pphLapisan4: _toDouble(json['pph_lapisan_4']),
      totalPphTerutang: _toDouble(json['total_pph_terutang']),
      jhtPegawai: _toDouble(json['jht_pegawai']),
      jpPegawai: _toDouble(json['jp_pegawai']),
    );
  }

  static double _toDouble(dynamic v) {
    if (v == null) return 0;
    if (v is double) return v;
    if (v is int) return v.toDouble();
    return double.tryParse(v.toString()) ?? 0;
  }
}