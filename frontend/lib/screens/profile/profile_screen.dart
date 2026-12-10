import 'package:flutter/material.dart';
import 'package:penggajian/models/profile.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';
import 'package:penggajian/utils/format_util.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final ApiService _api = ApiService();
  ProfileModel? _profile;
  bool _isLoading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadProfile();
  }

  Future<void> _loadProfile() async {
    setState(() { _isLoading = true; _error = null; });
    try {
      final res = await _api.get('/me');
      final userJson = res.data['data']?['user'] as Map<String, dynamic>? ?? {};
      final employeeJson = userJson['employee'] as Map<String, dynamic>? ?? {};
      final merged = {...userJson, ...employeeJson}
        ..['email'] = userJson['email']
        ..['nama_lengkap'] = employeeJson['nama_lengkap'] ?? userJson['name'];
      _profile = ProfileModel.fromJson(merged);
    } catch (e) {
      _error = ApiService.extractErrorMessage(e);
    }
    if (mounted) setState(() { _isLoading = false; });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Profil Saya')),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_isLoading) return const LoadingOverlay();
    if (_error != null) return ErrorView(_error!, onRetry: _loadProfile);
    final p = _profile;
    if (p == null) return const EmptyState(title: 'Data profil tidak ditemukan');
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(children: [
              CircleAvatar(
                radius: 44,
                backgroundColor: const Color(0xFFE3F2FD),
                child: Text(p.inisial ?? '?',
                  style: const TextStyle(fontSize: 28, fontWeight: FontWeight.bold, color: Color(0xFF1565C0))),
              ),
              const SizedBox(height: 12),
              Text(p.namaLengkap ?? '-', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
              Text(p.email ?? '-', style: const TextStyle(color: Colors.grey)),
              const SizedBox(height: 8),
              if (p.tanggalMasuk != null)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                  decoration: BoxDecoration(
                    color: const Color(0xFFE8F5E9),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: const Row(mainAxisSize: MainAxisSize.min, children: [
                    Icon(Icons.verified, size: 14, color: Color(0xFF2E7D32)),
                    SizedBox(width: 4),
                    Text('Terverifikasi', style: TextStyle(color: Color(0xFF2E7D32), fontSize: 12)),
                  ]),
                ),
            ]),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(children: [
              _profileRow('NIK', p.nik),
              _profileRow('Status', p.statusPegawai),
              _profileRow('Grade', p.grade),
              _profileRow('Jabatan', p.jabatan),
              _profileRow('Tanggal Masuk', FormatUtil.formatDate(p.tanggalMasuk)),
              _profileRow('Tanggal Keluar', FormatUtil.formatDate(p.tanggalKeluar)),
            ]),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(children: [
              _profileRow('Tempat Lahir', p.tempatLahir),
              _profileRow('Tanggal Lahir', p.tanggalLahir?.toIso8601String()),
              _profileRow('Jenis Kelamin', p.jenisKelamin),
              _profileRow('Agama', p.agama),
              _profileRow('Telepon', p.noTelepon),
              _profileRow('Alamat', p.alamat),
            ]),
          ),
        ),
        const SizedBox(height: 16),
        ElevatedButton.icon(
          onPressed: () => _showEditForm(context),
          icon: const Icon(Icons.edit),
          label: const Text('Edit Profil'),
          style: ElevatedButton.styleFrom(
            backgroundColor: const Color(0xFF1565C0),
            foregroundColor: Colors.white,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            padding: const EdgeInsets.symmetric(vertical: 12),
          ),
        ),
      ],
    );
  }

  Widget _profileRow(String label, String? value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(width: 120, child: Text(label, style: const TextStyle(color: Colors.grey, fontSize: 13))),
          Expanded(child: Text(value ?? '-', style: const TextStyle(fontSize: 13))),
        ],
      ),
    );
  }

  void _showEditForm(BuildContext context) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Form edit profil')),
    );
  }
}
