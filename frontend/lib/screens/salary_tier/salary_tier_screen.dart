import 'package:flutter/material.dart';
import 'package:penggajian/models/salary_tier.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';
import 'package:penggajian/utils/format_util.dart';

class SalaryTierScreen extends StatefulWidget {
  const SalaryTierScreen({super.key});

  @override
  State<SalaryTierScreen> createState() => _SalaryTierScreenState();
}

class _SalaryTierScreenState extends State<SalaryTierScreen> {
  final ApiService _api = ApiService();
  List<SalaryTierModel> _tiers = [];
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
      final res = await _api.get('/salary-tiers');
      dynamic data = res.data['data'];
      if (data is Map && data.containsKey('data')) data = data['data'];
      final list = (data is List ? data : []);
      _tiers = list.map((e) => SalaryTierModel.fromJson(e)).toList();
    } catch (e) {
      _error = ApiService.extractErrorMessage(e);
    }
    if (mounted) setState(() { _isLoading = false; });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Grade Gaji')),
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
    if (_tiers.isEmpty) return const EmptyState(title: 'Belum ada grade gaji');
    return RefreshIndicator(
      onRefresh: _loadData,
      child: ListView.builder(
        padding: const EdgeInsets.all(12),
        itemCount: _tiers.length,
        itemBuilder: (context, i) {
          final t = _tiers[i];
          return Card(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            margin: const EdgeInsets.only(bottom: 10),
            child: ExpansionTile(
              tilePadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
              childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
              leading: Container(
                width: 44, height: 44,
                decoration: BoxDecoration(
                  color: const Color(0xFFE3F2FD),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Center(
                  child: Text(t.nama ?? '-',
                    style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF1565C0))),
                ),
              ),
              title: Text(t.position?.nama ?? t.nama ?? '-', style: const TextStyle(fontWeight: FontWeight.w600)),
              subtitle: RupiahText(t.gajiPokok, style: const TextStyle(color: Color(0xFF2E7D32), fontWeight: FontWeight.w600)),
              children: [
                _detailRow('Gaji Pokok', t.gajiPokok),
                _detailRow('Tunj. Struktural', t.tunjStruktural),
                _detailRow('Tunj. Fungsional', t.tunjFungsional),
                _detailRow('Tunj. Komunikasi', t.tunjKomunikasi),
                _detailRow('Tunj. Kendaraan', t.tunjKendaraan),
                _detailRow('Tunj. Makan', t.tunjMakan),
                _detailRow('Tunj. Jobdesc', t.tunjJobdesc),
                const Divider(),
                _detailRow('Total Tunjangan', t.totalTunjangan, bold: true),
                _detailRow('Total Gaji', t.totalGaji, bold: true, color: const Color(0xFF1565C0)),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _detailRow(String label, double value, {bool bold = false, Color? color}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: TextStyle(fontSize: 13, fontWeight: bold ? FontWeight.w600 : FontWeight.normal)),
          RupiahText(value, style: TextStyle(fontSize: 13, fontWeight: bold ? FontWeight.bold : FontWeight.normal, color: color)),
        ],
      ),
    );
  }

  void _showForm(BuildContext context) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Form tambah/edit grade gaji')),
    );
  }
}
