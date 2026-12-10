import 'package:flutter/material.dart';
import 'package:penggajian/models/dashboard.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';
import 'package:penggajian/utils/format_util.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  final ApiService _api = ApiService();
  DashboardModel? _data;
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
      final res = await _api.get('/dashboard');
      _data = DashboardModel.fromJson(res.data['data'] ?? res.data);
    } catch (e) {
      _error = ApiService.extractErrorMessage(e);
    }
    if (mounted) setState(() { _isLoading = false; });
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) return const LoadingOverlay();
    if (_error != null) return ErrorView(_error!, onRetry: _loadData);
    return RefreshIndicator(
      onRefresh: _loadData,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _buildStatsGrid(),
          const SizedBox(height: 16),
          if (_data?.recentPayrolls != null && _data!.recentPayrolls!.isNotEmpty)
            _buildRecentPayrolls(),
        ],
      ),
    );
  }

  Widget _buildStatsGrid() {
    return GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      crossAxisSpacing: 12,
      mainAxisSpacing: 12,
      childAspectRatio: 1.4,
      children: [
        _StatCard(
          title: 'Total Karyawan',
          value: '${_data?.totalEmployees ?? 0}',
          icon: Icons.group,
          color: const Color(0xFF1565C0),
        ),
        _StatCard(
          title: 'Aktif',
          value: '${_data?.employeesActive ?? 0}',
          icon: Icons.person_outline,
          color: const Color(0xFF4CAF50),
        ),
        _StatCard(
          title: 'Penggajian Diproses',
          value: '${_data?.totalPayrollProcessed ?? 0}',
          icon: Icons.receipt,
          color: const Color(0xFFFF9800),
        ),
        _StatCard(
          title: 'Total Take Home Pay',
          value: FormatUtil.formatRupiah(_data?.totalTakeHomePay),
          icon: Icons.monetization_on,
          color: const Color(0xFF9C27B0),
        ),
        _StatCard(
          title: 'Total Pendapatan',
          value: FormatUtil.formatRupiah(_data?.totalPendapatan),
          icon: Icons.trending_up,
          color: const Color(0xFF00BCD4),
        ),
        _StatCard(
          title: 'Total Potongan',
          value: FormatUtil.formatRupiah(_data?.totalPotongan),
          icon: Icons.trending_down,
          color: const Color(0xFFE53935),
        ),
      ],
    );
  }

  Widget _buildRecentPayrolls() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text('Payroll Terbaru', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1))),
        const SizedBox(height: 8),
        ..._data!.recentPayrolls!.map((r) => Card(
          child: ListTile(
            dense: true,
            leading: CircleAvatar(
              radius: 16,
              backgroundColor: const Color(0xFFE3F2FD),
              child: Icon(_iconForStatus(r.status), size: 18, color: const Color(0xFF1565C0)),
            ),
            title: Text('${r.nama} (${r.nik})', style: const TextStyle(fontSize: 13)),
            subtitle: Text(FormatUtil.formatRupiah(r.gajiBersih), style: const TextStyle(fontSize: 11, color: Colors.grey)),
            trailing: Text(r.status ?? '', style: const TextStyle(fontSize: 11, color: Colors.grey)),
          ),
        )),
      ],
    );
  }

  IconData _iconForStatus(String? status) {
    switch (status) {
      case 'paid': return Icons.check_circle;
      case 'approved': return Icons.verified;
      case 'verified': return Icons.visibility;
      default: return Icons.drafts;
    }
  }
}

class _StatCard extends StatelessWidget {
  final String title, value;
  final IconData icon;
  final Color color;

  const _StatCard({required this.title, required this.value, required this.icon, required this.color});

  @override
  Widget build(BuildContext context) {
    return Card(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(title, style: const TextStyle(fontSize: 11, color: Colors.grey)),
                Icon(icon, size: 20, color: color),
              ],
            ),
            Text(value, style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: color)),
          ],
        ),
      ),
    );
  }
}