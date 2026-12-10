import 'package:flutter/material.dart';
import 'package:penggajian/models/incentive.dart';
import 'package:penggajian/models/employee.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';
import 'package:penggajian/utils/format_util.dart';

class IncentiveScreen extends StatefulWidget {
  const IncentiveScreen({super.key});

  @override
  State<IncentiveScreen> createState() => _IncentiveScreenState();
}

class _IncentiveScreenState extends State<IncentiveScreen> {
  final _api = ApiService();
  List<IncentiveModel> _data = [];
  List<EmployeeModel> _employees = [];
  bool _loading = true;
  double _totalInsentif = 0;

  late String _month;
  late String _year;
  int? _expandedId;
  IncentiveModel? _editingItem;

  String _selectedEmp = '';
  String _kelompok = 'Amin';
  final _nominalCtrl = TextEditingController();
  final _rateCtrl = TextEditingController();
  final _keteranganCtrl = TextEditingController();

  final _kelompokOptions = ['Amin', 'Sri', 'Livia', 'Budi', 'Dewi', 'Agus', 'Rina', 'Fitri'];

  static const _kelompokColors = {
    'Amin': Color(0xFFE91E63),
    'Sri': Color(0xFF9C27B0),
    'Livia': Color(0xFF2196F3),
    'Budi': Color(0xFF4CAF50),
    'Dewi': Color(0xFFFF9800),
    'Agus': Color(0xFF795548),
    'Rina': Color(0xFF607D8B),
    'Fitri': Color(0xFF00BCD4),
  };

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    _month = now.month.toString().padLeft(2, '0');
    _year = now.year.toString();
    _fetchEmployees();
    _fetchData();
  }

  @override
  void dispose() {
    _nominalCtrl.dispose();
    _rateCtrl.dispose();
    _keteranganCtrl.dispose();
    super.dispose();
  }

  Future<void> _fetchEmployees() async {
    try {
      final res = await _api.get('/employees', params: {'per_page': 100});
      _employees = (_extractData(res.data) as List?)?.map((e) => EmployeeModel.fromJson(e)).toList() ?? [];
    } catch (_) {}
  }

  Future<void> _fetchData() async {
    try {
      final p = '$_year-$_month';
      final res = await _api.get('/incentives', params: {'periode': p, 'per_page': 100});
      _data = (_extractData(res.data) as List?)?.map((e) => IncentiveModel.fromJson(e)).toList() ?? [];
      _totalInsentif = _data.fold(0, (sum, i) => sum + i.insentifDiterima);
    } catch (_) {} finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  dynamic _extractData(dynamic response) {
    if (response is Map) {
      if (response['data'] is Map && (response['data'] as Map).containsKey('data')) {
        return (response['data'] as Map)['data'];
      }
      return response['data'];
    }
    return response;
  }

  void _openAdd() {
    _editingItem = null;
    _selectedEmp = '';
    _kelompok = 'Amin';
    _nominalCtrl.clear();
    _rateCtrl.clear();
    _keteranganCtrl.clear();
    _showFormModal();
  }

  void _openEdit(IncentiveModel item) {
    _editingItem = item;
    _selectedEmp = item.employeeId.toString();
    _kelompok = item.kelompok ?? 'Amin';
    _nominalCtrl.text = item.nominalDepo.toString();
    _rateCtrl.text = item.persentaseRate.toString();
    _keteranganCtrl.text = item.keterangan ?? '';
    _showFormModal();
  }

  void _showFormModal() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
      ),
      builder: (ctx) => _buildFormModal(ctx),
    );
  }

  Widget _buildFormModal(BuildContext ctx) {
    return StatefulBuilder(
      builder: (context, setModalState) {
        return Container(
          padding: EdgeInsets.only(
            bottom: MediaQuery.of(ctx).viewInsets.bottom,
            left: 20, right: 20, top: 20,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _editingItem != null ? 'Edit Insentif' : 'Tambah Insentif Depo',
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1)),
                ),
                const SizedBox(height: 16),
                DropdownButtonFormField<int>(
                  value: int.tryParse(_selectedEmp),
                  decoration: const InputDecoration(labelText: 'Pilih Karyawan', border: OutlineInputBorder()),
                  items: _employees.map((e) => DropdownMenuItem(value: e.id, child: Text('${e.displayName} (${e.nik ?? ''})'))).toList(),
                  onChanged: (v) => setModalState(() => _selectedEmp = v.toString()),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: _kelompok,
                  decoration: const InputDecoration(labelText: 'Kelompok', border: OutlineInputBorder()),
                  items: _kelompokOptions.map((k) => DropdownMenuItem(value: k, child: Text(k))).toList(),
                  onChanged: (v) => setModalState(() => _kelompok = v ?? 'Amin'),
                ),
                const SizedBox(height: 8),
                TextFormField(controller: _nominalCtrl, decoration: const InputDecoration(labelText: 'Nominal Depo (Dana Dikelola)', border: OutlineInputBorder(), prefixText: 'Rp '), keyboardType: TextInputType.number),
                const SizedBox(height: 8),
                TextFormField(controller: _rateCtrl, decoration: const InputDecoration(labelText: 'Persentase Rate (%)', border: OutlineInputBorder()), keyboardType: const TextInputType.numberWithOptions(decimal: true)),
                const SizedBox(height: 8),
                TextFormField(controller: _keteranganCtrl, decoration: const InputDecoration(labelText: 'Keterangan', border: OutlineInputBorder()), maxLines: 2),
                const SizedBox(height: 16),
                Row(children: [
                  Expanded(child: OutlinedButton(onPressed: () => Navigator.pop(ctx), child: const Text('Batal'))),
                  const SizedBox(width: 12),
                  Expanded(child: ElevatedButton(onPressed: () { Navigator.pop(ctx); _handleSave(); }, child: const Text('Simpan'))),
                ]),
                const SizedBox(height: 16),
              ],
            ),
          ),
        );
      },
    );
  }

  Future<void> _handleSave() async {
    if (_selectedEmp.isEmpty) { _showSnackbar('Lengkapi data karyawan'); return; }
    final payload = {
      'employee_id': int.parse(_selectedEmp),
      'periode': '$_year-$_month',
      'kelompok': _kelompok,
      'nominal_depo': double.tryParse(_nominalCtrl.text) ?? 0,
      'persentase_rate': double.tryParse(_rateCtrl.text) ?? 0,
      'keterangan': _keteranganCtrl.text.isEmpty ? null : _keteranganCtrl.text,
    };
    try {
      if (_editingItem != null) {
        await _api.put('/incentives/${_editingItem!.id}', data: payload);
      } else {
        await _api.post('/incentives', data: payload);
      }
      _fetchData();
    } catch (e) {
      _showSnackbar(ApiService.extractErrorMessage(e));
    }
  }

  void _showSnackbar(String msg) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF5F5F5),
      body: _loading
          ? const LoadingOverlay()
          : Column(
              children: [
                _buildFilterBar(),
                _buildSummary(),
                Expanded(child: RefreshIndicator(
                  onRefresh: () async => _fetchData(),
                  child: _data.isEmpty
                      ? const EmptyState(title: 'Belum ada data insentif')
                      : ListView.builder(
                          padding: const EdgeInsets.all(12),
                          itemCount: _data.length,
                          itemBuilder: (ctx, i) => _buildCard(_data[i]),
                        ),
                )),
              ],
            ),
      floatingActionButton: FloatingActionButton(
        onPressed: _openAdd,
        backgroundColor: const Color(0xFF1E88E5),
        foregroundColor: Colors.white,
        child: const Icon(Icons.add),
      ),
    );
  }

  Widget _buildFilterBar() {
    final months = FormatUtil.getMonthOptions();
    final years = FormatUtil.getYearOptions();
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      color: Colors.white,
      child: Row(children: [
        _filterBtn(months.firstWhere((m) => m['value'] == _month)['label']!, () {
          showMenu(context: context, position: const RelativeRect.fromLTRB(50, 80, 50, 80),
            items: months.map((m) => PopupMenuItem(
              value: m['value'], child: Text(m['label']!),
              onTap: () => setState(() { _month = m['value']!; _fetchData(); }),
            )).toList(), elevation: 2,
          );
        }),
        const SizedBox(width: 8),
        _filterBtn(_year, () {
          showMenu(context: context, position: const RelativeRect.fromLTRB(50, 80, 50, 80),
            items: years.map((y) => PopupMenuItem(
              value: y, child: Text(y),
              onTap: () => setState(() { _year = y; _fetchData(); }),
            )).toList(), elevation: 2,
          );
        }),
      ]),
    );
  }

  Widget _filterBtn(String label, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: const Color(0xFFE3F2FD),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Text(label, style: const TextStyle(color: Color(0xFF1E88E5), fontWeight: FontWeight.w600)),
      ),
    );
  }

  Widget _buildSummary() {
    return Card(
      margin: const EdgeInsets.all(12),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(children: [
          Text('Total Insentif ${FormatUtil.getPeriodeLabel('$_year-$_month')}',
            style: const TextStyle(fontSize: 14, color: Colors.grey)),
          const SizedBox(height: 4),
          Text(FormatUtil.formatRupiah(_totalInsentif),
            style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: Color(0xFF1E88E5))),
        ]),
      ),
    );
  }

  Widget _buildCard(IncentiveModel item) {
    final isExpanded = _expandedId == item.id;
    final emp = item.employee;
    final empName = emp?.displayName ?? '#${item.employeeId}';
    final kelompokColor = _kelompokColors[item.kelompok] ?? Colors.grey;

    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              Expanded(child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(empName, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 4),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    decoration: BoxDecoration(color: kelompokColor, borderRadius: BorderRadius.circular(12)),
                    child: Text(item.kelompok ?? '-', style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w600)),
                  ),
                ],
              )),
              Text(FormatUtil.formatRupiah(item.insentifDiterima),
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF1E88E5))),
            ]),
            const Divider(height: 12),
            _row2('Nominal Depo/Dana', FormatUtil.formatRupiah(item.nominalDepo)),
            _row2('Persentase Rate', '${item.persentaseRate.toStringAsFixed(1)}%'),
            _row2('Insentif Diterima', FormatUtil.formatRupiah(item.insentifDiterima)),
            InkWell(
              onTap: () => setState(() => _expandedId = isExpanded ? null : item.id),
              child: Text(isExpanded ? 'Tutup' : 'Detail',
                style: const TextStyle(fontSize: 12, color: Color(0xFF1E88E5), fontWeight: FontWeight.w600)),
            ),
            if (isExpanded) ...[
              if (item.keterangan != null && item.keterangan!.isNotEmpty) ...[
                const Divider(),
                Text('Keterangan: ${item.keterangan}', style: const TextStyle(fontSize: 12, fontStyle: FontStyle.italic)),
              ],
              Row(mainAxisAlignment: MainAxisAlignment.end, children: [
                OutlinedButton.icon(onPressed: () => _openEdit(item), icon: const Icon(Icons.edit, size: 16), label: const Text('Edit')),
                const SizedBox(width: 8),
                TextButton.icon(onPressed: () async {
                  try { await _api.delete('/incentives/${item.id}'); _fetchData(); } catch (_) {}
                }, icon: const Icon(Icons.delete, size: 16, color: Colors.red), label: const Text('Hapus', style: TextStyle(color: Colors.red))),
              ]),
            ],
          ],
        ),
      ),
    );
  }

  Widget _row2(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        Text(label, style: const TextStyle(fontSize: 12, color: Colors.grey)),
        Text(value, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
      ]),
    );
  }
}
