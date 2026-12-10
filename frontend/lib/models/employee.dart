import 'package:penggajian/models/position.dart';
import 'package:penggajian/models/user.dart';

class EmployeeModel {
  final int id;
  final String? nik;
  final UserModel? user;
  final PositionModel? jobPosition;
  final String? nip;
  final String? fullName;
  final String? grade;
  final String? employmentStatus;
  final String? statusPegawai;
  final String? statusKerja;
  final String? position;
  final String? department;
  final int? positionId;
  final String? placeOfBirth;
  final String? dateOfBirth;
  final String? gender;
  final String? address;
  final String? phone;
  final String? religion;
  final String? maritalStatus;
  final String? namaPasangan;
  final String? pendidikan;
  final String? jurusan;
  final String? joinDate;
  final String? tanggalPkwt;
  final String? tanggalTetap;
  final String? tanggalKeluar;
  final String? alasanResign;
  final String? bankName;
  final String? bankAccount;
  final String? bpjsKesehatan;
  final String? bpjsKetenagakerjaan;
  final String? npwp;
  final String? ptkpStatus;
  final bool isActive;
  final double gajiPokok;
  final double tunjanganJabatan;
  final double tunjanganTetap;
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

  EmployeeModel({
    required this.id,
    this.nik,
    this.user,
    this.jobPosition,
    this.nip,
    this.fullName,
    this.grade,
    this.employmentStatus,
    this.statusPegawai,
    this.statusKerja,
    this.position,
    this.department,
    this.positionId,
    this.placeOfBirth,
    this.dateOfBirth,
    this.gender,
    this.address,
    this.phone,
    this.religion,
    this.maritalStatus,
    this.namaPasangan,
    this.pendidikan,
    this.jurusan,
    this.joinDate,
    this.tanggalPkwt,
    this.tanggalTetap,
    this.tanggalKeluar,
    this.alasanResign,
    this.bankName,
    this.bankAccount,
    this.bpjsKesehatan,
    this.bpjsKetenagakerjaan,
    this.npwp,
    this.ptkpStatus,
    this.isActive = true,
    this.gajiPokok = 0,
    this.tunjanganJabatan = 0,
    this.tunjanganTetap = 0,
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
  });

  factory EmployeeModel.fromJson(Map<String, dynamic> json) {
    return EmployeeModel(
      id: json['id'] ?? 0,
      nik: json['nik'],
      user: json['user'] != null ? UserModel.fromJson(json['user']) : null,
      jobPosition: json['job_position'] != null ? PositionModel.fromJson(json['job_position']) : null,
      nip: json['nip'],
      fullName: json['user']?['name'],
      grade: json['grade'],
      employmentStatus: json['employment_status'],
      statusPegawai: json['status_pegawai'],
      statusKerja: json['status_kerja'],
      position: json['position'],
      department: json['department'],
      positionId: json['position_id'],
      placeOfBirth: json['place_of_birth'],
      dateOfBirth: json['date_of_birth'],
      gender: json['gender'],
      address: json['address'],
      phone: json['phone'],
      religion: json['religion'],
      maritalStatus: json['marital_status'],
      namaPasangan: json['nama_pasangan'],
      pendidikan: json['pendidikan'],
      jurusan: json['jurusan'],
      joinDate: json['join_date'],
      tanggalPkwt: json['tanggal_pkwt'],
      tanggalTetap: json['tanggal_tetap'],
      tanggalKeluar: json['tanggal_keluar'],
      alasanResign: json['alasan_resign'],
      bankName: json['bank_name'],
      bankAccount: json['bank_account'],
      bpjsKesehatan: json['bpjs_kesehatan'],
      bpjsKetenagakerjaan: json['bpjs_ketenagakerjaan'],
      npwp: json['npwp'],
      ptkpStatus: json['ptkp_status'],
      isActive: json['is_active'] == true || json['is_active'] == 1,
      gajiPokok: _toDouble(json['gaji_pokok']),
      tunjanganJabatan: _toDouble(json['tunjangan_jabatan']),
      tunjanganTetap: _toDouble(json['tunjangan_tetap']),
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
    );
  }

  String get displayName => user?.name ?? fullName ?? nik ?? '#$id';

  static double _toDouble(dynamic v) {
    if (v == null) return 0;
    if (v is double) return v;
    if (v is int) return v.toDouble();
    return double.tryParse(v.toString()) ?? 0;
  }
}