import 'package:flutter/material.dart';
import 'package:penggajian/models/employee.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';

class SettingPegawaiScreen extends StatefulWidget {
  const SettingPegawaiScreen({super.key});

  @override
  State<SettingPegawaiScreen> createState() => _SettingPegawaiScreenState();
}

class _SettingPegawaiScreenState extends State<SettingPegawaiScreen> {
  final ApiService _api = ApiService();
  List<EmployeeModel> _employees = [];
  bool _isLoading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() { _isLoading = true; _error = null; });
    try {
      final res = await _api.get('/employees', params: {'with_settings': true});
      dynamic data = res.data['data'];
      if (data is Map && data.containsKey('data')) data = data['data'];
      final list = (data is List ? data : []);
      _employees = list.map((e) => EmployeeModel.fromJson(e)).toList();
    } catch (e) {
      _error = ApiService.extractErrorMessage(e);
    }
    if (mounted) setState(() { _isLoading = false; });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Setting Pegawai')),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_isLoading) return const LoadingOverlay();
    if (_error != null) return ErrorView(_error!, onRetry: _loadData);
    if (_employees.isEmpty) return const EmptyState(title: 'Tidak ada pegawai');
    return RefreshIndicator(
      onRefresh: _loadData,
      child: ListView.builder(
        padding: const EdgeInsets.all(12),
        itemCount: _employees.length,
        itemBuilder: (context, i) {
          final e = _employees[i];
          return Card(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              leading: CircleAvatar(
                backgroundColor: const Color(0xFFE3F2FD),
                child: Text((e.fullName ?? '?')[0].toUpperCase(),
                  style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF1565C0))),
              ),
              title: Text(e.displayName, style: const TextStyle(fontWeight: FontWeight.w600)),
              subtitle: Text(e.nik ?? '-'),
              trailing: const Icon(Icons.chevron_right, color: Colors.grey),
              onTap: () => _showSettings(context, e),
            ),
          );
        },
      ),
    );
  }

  void _showSettings(BuildContext context, EmployeeModel e) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Setting untuk ${e.displayName}')),
    );
  }
}
