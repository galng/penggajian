import 'package:flutter/material.dart';
import 'package:penggajian/models/loan.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';
import 'package:penggajian/utils/format_util.dart';

class LoanScreen extends StatefulWidget {
  const LoanScreen({super.key});

  @override
  State<LoanScreen> createState() => _LoanScreenState();
}

class _LoanScreenState extends State<LoanScreen> {
  final ApiService _api = ApiService();
  List<LoanModel> _loans = [];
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
      final res = await _api.get('/loans');
      dynamic data = res.data['data'];
      if (data is Map && data.containsKey('data')) data = data['data'];
      final list = (data is List ? data : []);
      _loans = list.map((e) => LoanModel.fromJson(e)).toList();
    } catch (e) {
      _error = ApiService.extractErrorMessage(e);
    }
    if (mounted) setState(() { _isLoading = false; });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Pinjaman Karyawan')),
      body: _buildBody(),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showForm(context),
        child: const Icon(Icons.add),
      ),
    );
  }

  Widget _buildBody() {
    if (_isLoading) return const LoadingOverlay();
    if (_error != null) return ErrorView(_error!, onRetry: _loadData);
    if (_loans.isEmpty) return const EmptyState(title: 'Belum ada pinjaman');
    return RefreshIndicator(
      onRefresh: _loadData,
      child: ListView.builder(
        padding: const EdgeInsets.all(12),
        itemCount: _loans.length,
        itemBuilder: (context, i) {
          final l = _loans[i];
          final isActive = l.status == 'aktif';
          return Card(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              leading: CircleAvatar(
                backgroundColor: isActive ? const Color(0xFFE3F2FD) : Colors.grey[100],
                child: Icon(Icons.account_balance, color: isActive ? const Color(0xFF1565C0) : Colors.grey),
              ),
              title: Text(l.employee?.displayName ?? 'Karyawan #${l.employeeId}',
                style: const TextStyle(fontWeight: FontWeight.w600)),
              subtitle: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Pinjaman: ${FormatUtil.formatRupiah(l.totalPinjaman)}'),
                  Text('Sisa: ${FormatUtil.formatRupiah(l.angsuranPerbulan)} (${l.sisaAngsuran}/${l.tenor} cicilan)',
                    style: TextStyle(fontSize: 12, color: isActive ? Colors.orange[700] : Colors.grey)),
                ],
              ),
              trailing: StatusBadge(l.status ?? 'aktif'),
              onTap: () => _showDetail(context, l),
            ),
          );
        },
      ),
    );
  }

  void _showDetail(BuildContext context, LoanModel l) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Pinjaman: ${FormatUtil.formatRupiah(l.totalPinjaman)}')),
    );
  }

  void _showForm(BuildContext context) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Form pinjaman')),
    );
  }
}
