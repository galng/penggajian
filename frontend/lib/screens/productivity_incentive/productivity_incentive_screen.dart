import 'package:flutter/material.dart';
import 'package:penggajian/models/productivity_incentive.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';
import 'package:penggajian/utils/format_util.dart';

class ProductivityIncentiveScreen extends StatefulWidget {
  const ProductivityIncentiveScreen({super.key});

  @override
  State<ProductivityIncentiveScreen> createState() => _ProductivityIncentiveScreenState();
}

class _ProductivityIncentiveScreenState extends State<ProductivityIncentiveScreen> {
  final ApiService _api = ApiService();
  List<ProductivityIncentiveModel> _items = [];
  bool _isLoading = true;
  String? _error;
  String _selectedMonth = DateTime.now().month.toString().padLeft(2, '0');
  String _selectedYear = DateTime.now().year.toString();

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() { _isLoading = true; _error = null; });
    try {
      final periode = '$_selectedYear-$_selectedMonth';
      final res = await _api.get('/productivity-incentives', params: {'periode': periode});
      dynamic data = res.data['data'];
      if (data is Map && data.containsKey('data')) data = data['data'];
      final list = (data is List ? data : []);
      _items = list.map((e) => ProductivityIncentiveModel.fromJson(e)).toList();
    } catch (e) {
      _error = ApiService.extractErrorMessage(e);
    }
    if (mounted) setState(() { _isLoading = false; });
  }

  void _showMonthPicker() {
    showDialog(
      context: context,
      builder: (ctx) => SimpleDialog(
        title: const Text('Pilih Bulan'),
        children: FormatUtil.getMonthOptions().map((m) {
          return SimpleDialogOption(
            onPressed: () {
              setState(() { _selectedMonth = m['value']!; });
              Navigator.pop(ctx);
              _loadData();
            },
            child: Text(m['label']!),
          );
        }).toList(),
      ),
    );
  }

  void _showYearPicker() {
    showDialog(
      context: context,
      builder: (ctx) => SimpleDialog(
        title: const Text('Pilih Tahun'),
        children: FormatUtil.getYearOptions().map((y) {
          return SimpleDialogOption(
            onPressed: () {
              setState(() { _selectedYear = y; });
              Navigator.pop(ctx);
              _loadData();
            },
            child: Text(y),
          );
        }).toList(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Insentif Produktivitas')),
      body: Column(
        children: [
          PeriodPicker(
            month: _selectedMonth,
            year: _selectedYear,
            onMonthTap: _showMonthPicker,
            onYearTap: _showYearPicker,
          ),
          Expanded(child: _buildBody()),
        ],
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showForm(context),
        child: const Icon(Icons.add),
      ),
    );
  }

  Widget _buildBody() {
    if (_isLoading) return const LoadingOverlay();
    if (_error != null) return ErrorView(_error!, onRetry: _loadData);
    if (_items.isEmpty) return const EmptyState(title: 'Belum ada data insentif', subtitle: 'Tekan + untuk menambah');
    return RefreshIndicator(
      onRefresh: _loadData,
      child: ListView.builder(
        padding: const EdgeInsets.all(12),
        itemCount: _items.length,
        itemBuilder: (context, i) {
          final item = _items[i];
          return Card(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            margin: const EdgeInsets.only(bottom: 10),
            child: ExpansionTile(
              tilePadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
              leading: CircleAvatar(
                backgroundColor: const Color(0xFFE3F2FD),
                child: Text((item.employee?.displayName ?? '?')[0].toUpperCase(),
                  style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF1565C0))),
              ),
              title: Text(item.employee?.displayName ?? 'Karyawan #${item.employeeId}',
                style: const TextStyle(fontWeight: FontWeight.w600)),
              subtitle: Row(
                children: [
                  RupiahText(item.nilaiInsentif, style: const TextStyle(fontSize: 13, color: Color(0xFF2E7D32))),
                ],
              ),
              children: [
                _detailRow('Nama Nasabah', item.namaNasabah ?? '-'),
                _detailRow('Plafond', FormatUtil.formatRupiah(item.plafond)),
                _detailRow('Fund Adm', FormatUtil.formatRupiah(item.fundAdm)),
                _detailRow('Pend Adm', FormatUtil.formatRupiah(item.pendAdm)),
                _detailRow('Rate', '${item.persentaseRate}%'),
                _detailRow('Nilai Insentif', FormatUtil.formatRupiah(item.nilaiInsentif), bold: true),
                if (item.keterangan != null && item.keterangan!.isNotEmpty)
                  _detailRow('Keterangan', item.keterangan!),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _detailRow(String label, String value, {bool bold = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 2),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: TextStyle(fontSize: 13, fontWeight: bold ? FontWeight.w600 : FontWeight.normal)),
          Text(value, style: TextStyle(fontSize: 13, fontWeight: bold ? FontWeight.bold : FontWeight.normal)),
        ],
      ),
    );
  }

  void _showForm(BuildContext context) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Form insentif produktivitas')),
    );
  }
}
