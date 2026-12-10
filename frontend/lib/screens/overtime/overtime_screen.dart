import 'package:flutter/material.dart';
import 'package:penggajian/models/overtime.dart';
import 'package:penggajian/models/employee.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';
import 'package:penggajian/utils/format_util.dart';

class OvertimeScreen extends StatefulWidget {
  const OvertimeScreen({super.key});

  @override
  State<OvertimeScreen> createState() => _OvertimeScreenState();
}

class _OvertimeScreenState extends State<OvertimeScreen> {
  final _api = ApiService();
  List<OvertimeModel> _data = [];
  List<EmployeeModel> _employees = [];
  bool _loading = true;

  late String _month;
  late String _year;
  int? _expandedId;
  OvertimeModel? _editingItem;

  String _selectedEmp = '';
  final _totalJamCtrl = TextEditingController();
  final _gajiCtrl = TextEditingController();
  final _notesCtrl = TextEditingController();
  String _statusHari = 'kerja';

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
    _totalJamCtrl.dispose();
    _gajiCtrl.dispose();
    _notesCtrl.dispose();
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
      final res = await _api.get('/overtimes', params: {'periode': p, 'per_page': 100});
      _data = (_extractData(res.data) as List?)?.map((e) => OvertimeModel.fromJson(e)).toList() ?? [];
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
    _totalJamCtrl.clear();
    _gajiCtrl.clear();
    _notesCtrl.clear();
    _statusHari = 'kerja';
    _showFormModal();
  }

  void _openEdit(OvertimeModel item) {
    _editingItem = item;
    _selectedEmp = item.employeeId.toString();
    _totalJamCtrl.text = item.totalJamLembur.toString();
    _gajiCtrl.text = item.gajiDiterima.toString();
    _notesCtrl.text = item.notes ?? '';
    _statusHari = item.statusHari ?? 'kerja';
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
                  _editingItem != null ? 'Edit Lembur' : 'Tambah Lembur',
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
                TextFormField(controller: _totalJamCtrl, decoration: const InputDecoration(labelText: 'Total Jam Lembur', border: OutlineInputBorder()), keyboardType: TextInputType.number),
                const SizedBox(height: 8),
                TextFormField(controller: _gajiCtrl, decoration: const InputDecoration(labelText: 'Gaji Diterima (Dasar Upah)', border: OutlineInputBorder(), prefixText: 'Rp '), keyboardType: TextInputType.number),
                const SizedBox(height: 8),
                DropdownButtonFormField<String>(
                  value: _statusHari,
                  decoration: const InputDecoration(labelText: 'Status Hari', border: OutlineInputBorder()),
                  items: const [
                    DropdownMenuItem(value: 'kerja', child: Text('Hari Kerja')),
                    DropdownMenuItem(value: 'libur', child: Text('Hari Libur')),
                  ],
                  onChanged: (v) => setModalState(() => _statusHari = v ?? 'kerja'),
                ),
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(color: const Color(0xFFE3F2FD), borderRadius: BorderRadius.circular(8)),
                  child: const Text(
                    'Upah per jam dihitung otomatis: Gaji / 173. Perhitungan UU: jam1 (1.5x), jam selanjutnya (2x). Bonus makan Rp50,000 jika >= 3 jam.',
                    style: TextStyle(fontSize: 12, color: Color(0xFF1565C0)),
                  ),
                ),
                const SizedBox(height: 8),
                TextFormField(controller: _notesCtrl, decoration: const InputDecoration(labelText: 'Catatan', border: OutlineInputBorder()), maxLines: 2),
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
      'total_jam_lembur': double.tryParse(_totalJamCtrl.text) ?? 0,
      'gaji_diterima': double.tryParse(_gajiCtrl.text) ?? 0,
      'status_hari': _statusHari,
      'notes': _notesCtrl.text.isEmpty ? null : _notesCtrl.text,
    };
    try {
      if (_editingItem != null) {
        await _api.put('/overtimes/${_editingItem!.id}', data: payload);
      } else {
        await _api.post('/overtimes', data: payload);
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
                Expanded(child: RefreshIndicator(
                  onRefresh: () async => _fetchData(),
                  child: _data.isEmpty
                      ? const EmptyState(title: 'Belum ada data lembur')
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

  Widget _buildCard(OvertimeModel item) {
    final isExpanded = _expandedId == item.id;
    final emp = item.employee;
    final empName = emp?.displayName ?? '#${item.employeeId}';

    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(children: [
              Expanded(child: Text(empName, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold))),
              if (item.bonusMakan)
                StatusBadge('hadir'),
            ]),
            const Divider(height: 12),
            _row2('Total Jam Lembur', '${item.totalJamLembur.toStringAsFixed(1)} Jam'),
            _row2('Upah Per Jam', FormatUtil.formatRupiah(item.upahPerjam)),
            const Divider(height: 8),
            _row2('Perhitungan UU', FormatUtil.formatRupiah(item.totalLemburUu)),
            _row2('Perhitungan Perusahaan', FormatUtil.formatRupiah(item.totalLemburPerusahaan)),
            if (item.bonusMakanAmount > 0)
              _row2('Bonus Uang Makan', FormatUtil.formatRupiah(item.bonusMakanAmount)),
            const Divider(height: 8),
            _row2('Total Lembur (UU)', FormatUtil.formatRupiah(item.totalLemburUu), bold: true, color: const Color(0xFF1E88E5)),
            _row2('Total Lembur (Perusahaan)', FormatUtil.formatRupiah(item.totalLemburPerusahaan), bold: true, color: const Color(0xFF1E88E5)),
            InkWell(
              onTap: () => setState(() => _expandedId = isExpanded ? null : item.id),
              child: Text(isExpanded ? 'Sembunyikan Detail' : 'Lihat Detail Perhitungan',
                style: const TextStyle(fontSize: 12, color: Color(0xFF1E88E5), fontWeight: FontWeight.w600)),
            ),
            if (isExpanded) ...[
              const Divider(),
              const Text('Detail Perhitungan', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
              const SizedBox(height: 4),
              _detailText('Upah Perjam: ${FormatUtil.formatRupiah(item.upahPerjam)}'),
              const SizedBox(height: 4),
              const Text('Perhitungan UU Ketenagakerjaan:', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1))),
              _detailText('Jam Pertama (1.5x): ${FormatUtil.formatRupiah(item.lemburUuJam1)}'),
              _detailText('Jam Selanjutnya (2x): ${FormatUtil.formatRupiah(item.lemburUuSelanjutnya)}'),
              const SizedBox(height: 4),
              const Text('Perhitungan Perusahaan:', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1))),
              _detailText('Jam 1-8 (x2): ${item.lemburHariKerja8jam.toStringAsFixed(0)} jam'),
              _detailText('Jam 9 (x3): ${item.lemburHariKerja9jam.toStringAsFixed(0)} jam'),
              _detailText('Jam 10-12 (x4): ${item.lemburHariKerja1012jam.toStringAsFixed(0)} jam'),
              if (item.lemburLuarHariKerja > 0)
                _detailText('Luar Hari Kerja: ${item.lemburLuarHariKerja.toStringAsFixed(0)} jam (x2 - x3)'),
              if (item.bonusMakanAmount > 0)
                _detailText('Bonus Makan (>=3 jam): ${FormatUtil.formatRupiah(item.bonusMakanAmount)}'),
              if (item.notes != null && item.notes!.isNotEmpty)
                _detailText('Catatan: ${item.notes}'),
              const SizedBox(height: 8),
              const Text('Catatan Formula:', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.grey)),
              const Text('Hari Kerja: Jam 1-8 (x2), Jam 9 (x3), Jam 10-12 (x4)', style: TextStyle(fontSize: 11, color: Colors.grey, fontStyle: FontStyle.italic)),
              const Text('Luar Hari Kerja: 1-8 jam (x2), >8 jam (x3)', style: TextStyle(fontSize: 11, color: Colors.grey, fontStyle: FontStyle.italic)),
              const Text('Bonus Makan Rp50,000 jika lembur >= 3 jam', style: TextStyle(fontSize: 11, color: Colors.grey, fontStyle: FontStyle.italic)),
              Row(mainAxisAlignment: MainAxisAlignment.end, children: [
                OutlinedButton.icon(onPressed: () => _openEdit(item), icon: const Icon(Icons.edit, size: 16), label: const Text('Edit')),
                const SizedBox(width: 8),
                TextButton.icon(onPressed: () async {
                  try { await _api.delete('/overtimes/${item.id}'); _fetchData(); } catch (_) {}
                }, icon: const Icon(Icons.delete, size: 16, color: Colors.red), label: const Text('Hapus', style: TextStyle(color: Colors.red))),
              ]),
            ],
          ],
        ),
      ),
    );
  }

  Widget _row2(String label, String value, {bool bold = false, Color? color}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        Text(label, style: TextStyle(fontSize: 12, color: Colors.grey[600])),
        Text(value, style: TextStyle(fontSize: 14, fontWeight: bold ? FontWeight.bold : FontWeight.w600, color: color)),
      ]),
    );
  }

  Widget _detailText(String text) {
    return Padding(
      padding: const EdgeInsets.only(left: 8, bottom: 2),
      child: Text(text, style: const TextStyle(fontSize: 12, color: Colors.grey)),
    );
  }
}
