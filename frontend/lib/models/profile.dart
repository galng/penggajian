class ProfileModel {
  final int id;
  final String? nik;
  final String? namaLengkap;
  final String? email;
  final String? tempatLahir;
  final DateTime? tanggalLahir;
  final String? jenisKelamin;
  final String? agama;
  final String? alamat;
  final String? noTelepon;
  final String? statusPegawai;
  final String? grade;
  final String? jabatan;
  final String? tanggalMasuk;
  final String? tanggalKeluar;

  ProfileModel({
    required this.id,
    this.nik,
    this.namaLengkap,
    this.email,
    this.tempatLahir,
    this.tanggalLahir,
    this.jenisKelamin,
    this.agama,
    this.alamat,
    this.noTelepon,
    this.statusPegawai,
    this.grade,
    this.jabatan,
    this.tanggalMasuk,
    this.tanggalKeluar,
  });

  factory ProfileModel.fromJson(Map<String, dynamic> json) {
    return ProfileModel(
      id: json['id'] ?? 0,
      nik: json['nik'],
      namaLengkap: json['user']?['name'] ?? json['name'],
      email: json['user']?['email'] ?? json['email'],
      tempatLahir: json['place_of_birth'],
      tanggalLahir: json['date_of_birth'] != null
          ? DateTime.tryParse(json['date_of_birth'])
          : null,
      jenisKelamin: json['gender'],
      agama: json['religion'],
      alamat: json['address'],
      noTelepon: json['phone'],
      statusPegawai: json['employment_status'],
      grade: json['grade'],
      jabatan: json['position'],
      tanggalMasuk: json['join_date'],
      tanggalKeluar: json['tanggal_keluar'],
    );
  }

  Map<String, dynamic> toJson() => {
    'place_of_birth': tempatLahir,
    'date_of_birth': tanggalLahir?.toIso8601String(),
    'gender': jenisKelamin,
    'religion': agama,
    'address': alamat,
    'phone': noTelepon,
  };

  String? get inisial {
    if (namaLengkap == null || namaLengkap!.isEmpty) return null;
    final parts = namaLengkap!.split(' ');
    if (parts.length >= 2) {
      return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
    }
    return parts[0][0].toUpperCase();
  }
}