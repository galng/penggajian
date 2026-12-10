import 'package:flutter/material.dart';
import 'package:penggajian/models/bpjs.dart';
import 'package:penggajian/models/employee.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';
import 'package:penggajian/utils/format_util.dart';

class BpjsScreen extends StatefulWidget {
  const BpjsScreen({super.key});

  @override
  State<BpjsScreen> createState() => _BpjsScreenState();
}

class _BpjsScreenState extends State<BpjsScreen> {
  final _api = ApiService();
  List<BpjsModel> _data = [];
  List<EmployeeModel> _employees = [];
  bool _loading = true;

  late String _month;
  late String _year;
  int? _expandedId;
  BpjsModel? _editingItem;
  String _selectedEmp = '';
  final _upahCtrl = TextEditingController();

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
    _upahCtrl.dispose();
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
      final res = await _api.get('/bpjs', params: {'periode': p, 'per_page': 50});
      _data = (_extractData(res.data) as List?)?.map((e) => BpjsModel.fromJson(e)).toList() ?? [];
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
    _upahCtrl.clear();
    _showFormModal();
  }

  void _openEdit(BpjsModel item) {
    _editingItem = item;
    _selectedEmp = item.employeeId.toString();
    _upahCtrl.text = item.upahSebulan.toString();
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
                  _editingItem != null ? 'Edit BPJS' : 'Tambah BPJS',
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
                TextFormField(
                  controller: _upahCtrl,
                  decoration: const InputDecoration(labelText: 'Upah Sebulan', border: OutlineInputBorder(), prefixText: 'Rp '),
                  keyboardType: TextInputType.number,
                ),
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(color: const Color(0xFFE3F2FD), borderRadius: BorderRadius.circular(8)),
                  child: const Text(
                    'Perhitungan otomatis: JHT (3,7%), JKK+JKM (0,54%), JP (2%), JPK (5%) ditanggung perusahaan. JP (1%) dan JHT (2%) dipotong dari pegawai.',
                    style: TextStyle(fontSize: 12, color: Color(0xFF1565C0)),
                  ),
                ),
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
    if (_selectedEmp.isEmpty) { _showSnackbar('Pilih karyawan'); return; }
    final payload = {
      'employee_id': int.parse(_selectedEmp),
      'periode': '$_year-$_month',
      'upah_sebulan': double.tryParse(_upahCtrl.text) ?? 0,
    };
    try {
      if (_editingItem != null) {
        await _api.put('/bpjs/${_editingItem!.id}', data: payload);
      } else {
        await _api.post('/bpjs', data: payload);
      }
      _fetchData();
    } catch (e) {
      _showSnackbar(ApiService.extractErrorMessage(e));
    }
  }

  void _confirmDelete(BpjsModel item) {
    showDialog(context: context, builder: (ctx) => AlertDialog(
      title: const Text('Hapus BPJS'),
      content: const Text('Yakin ingin menghapus?'),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Batal')),
        TextButton(onPressed: () async {
          Navigator.pop(ctx);
          try { await _api.delete('/bpjs/${item.id}'); _fetchData(); } catch (_) {}
        }, child: const Text('Hapus', style: TextStyle(color: Colors.red))),
      ],
    ));
  }

  void _showSnackbar(String msg) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
  }

  List<BpjsModel> get _currentData => _data;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF5F5F5),
      appBar: AppBar(
        title: const Text('BPJS'),
        backgroundColor: const Color(0xFF0D47A1),
        foregroundColor: Colors.white,
      ),
      body: _loading
          ? const LoadingOverlay()
          : Column(
              children: [
                _buildFilterBar(),
                Expanded(child: RefreshIndicator(
                  onRefresh: () async => _fetchData(),
                  child: _currentData.isEmpty
                      ? const EmptyState(title: 'Belum ada data BPJS', subtitle: 'Tekan + untuk menambah')
                      : ListView.builder(
                          padding: const EdgeInsets.all(12),
                          itemCount: _currentData.length,
                          itemBuilder: (ctx, i) => _buildCard(_currentData[i]),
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
          border: Border.all(color: const Color(0xFF1E88E5)),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Text(label, style: const TextStyle(color: Color(0xFF1E88E5), fontWeight: FontWeight.w600)),
      ),
    );
  }

  Widget _buildCard(BpjsModel item) {
    final isExpanded = _expandedId == item.id;
    final emp = item.employee;
    final empName = emp?.displayName ?? '#${item.employeeId}';

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: InkWell(
        onTap: () => setState(() => _expandedId = isExpanded ? null : item.id),
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [
                Expanded(child: Text(empName, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1)))),
                Text(isExpanded ? '\u25B2' : '\u25BC', style: const TextStyle(fontSize: 12, color: Colors.grey)),
              ]),
              const Divider(height: 16),
              Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                const Text('Upah Sebulan', style: TextStyle(fontSize: 13, color: Colors.grey)),
                Text(FormatUtil.formatRupiah(item.upahSebulan), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              ]),
              const Divider(height: 12),
              const Text('Tunjangan Ditanggung Perusahaan', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Colors.grey)),
              _contribRow('JHT (3,7%)', item.jhtPerusahaan),
              _contribRow('JKK + JKM (0,54%)', item.jkkJkmPerusahaan),
              _contribRow('JP (2%)', item.jpPerusahaan),
              _contribRow('JPK / Kesehatan (5%)', item.jpkPerusahaan),
              _totalRow('Total Tunjangan', item.totalTunjangan, const Color(0xFF1E88E5)),
              const Divider(height: 8),
              const Text('Potongan Pegawai', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Colors.grey)),
              _contribRow('JP Pegawai (1%)', item.jpPegawai),
              _contribRow('JHT Pegawai (2%)', item.jhtPegawai),
              _totalRow('Total Iuran', item.totalIuran, const Color(0xFFE65100)),
              if (isExpanded) ...[
                const Divider(height: 12),
                const Text('Rincian Lengkap', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                _detailRow('Upah Sebulan', FormatUtil.formatRupiah(item.upahSebulan)),
                const Divider(),
                const Text('Perusahaan', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Color(0xFF1E88E5))),
                _detailRow('JHT (3,7%)', FormatUtil.formatRupiah(item.jhtPerusahaan)),
                _detailRow('JKK + JKM (0,54%)', FormatUtil.formatRupiah(item.jkkJkmPerusahaan)),
                _detailRow('JP (2%)', FormatUtil.formatRupiah(item.jpPerusahaan)),
                _detailRow('JPK / Kesehatan (5%)', FormatUtil.formatRupiah(item.jpkPerusahaan)),
                _detailRow('Total Tunjangan', FormatUtil.formatRupiah(item.totalTunjangan), color: const Color(0xFF1E88E5)),
                const Divider(),
                const Text('Karyawan', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Color(0xFF1E88E5))),
                _detailRow('JP (1%)', FormatUtil.formatRupiah(item.jpPegawai)),
                _detailRow('JHT (2%)', FormatUtil.formatRupiah(item.jhtPegawai)),
                _detailRow('Total Iuran', FormatUtil.formatRupiah(item.totalIuran), color: const Color(0xFFE65100)),
                Row(mainAxisAlignment: MainAxisAlignment.end, children: [
                  OutlinedButton.icon(onPressed: () => _openEdit(item), icon: const Icon(Icons.edit, size: 16), label: const Text('Edit')),
                  const SizedBox(width: 8),
                  TextButton.icon(onPressed: () => _confirmDelete(item), icon: const Icon(Icons.delete, size: 16, color: Colors.red), label: const Text('Hapus', style: TextStyle(color: Colors.red))),
                ]),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _contribRow(String label, double value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2, horizontal: 8),
      child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        Text(label, style: const TextStyle(fontSize: 13, color: Colors.grey)),
        Text(FormatUtil.formatRupiah(value), style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
      ]),
    );
  }

  Widget _totalRow(String label, double value, Color color) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 8),
      child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        Text(label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
        Text(FormatUtil.formatRupiah(value), style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: color)),
      ]),
    );
  }

  Widget _detailRow(String label, String value, {Color? color}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 8),
      child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        Text(label, style: const TextStyle(fontSize: 13)),
        Text(value, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: color)),
      ]),
    );
  }
}
