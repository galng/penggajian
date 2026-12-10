import 'package:flutter/material.dart';
import 'package:penggajian/models/pph21.dart';
import 'package:penggajian/models/employee.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';
import 'package:penggajian/utils/format_util.dart';
import 'package:penggajian/utils/pph_util.dart';

class PPH21Screen extends StatefulWidget {
  const PPH21Screen({super.key});

  @override
  State<PPH21Screen> createState() => _PPH21ScreenState();
}

class _PPH21ScreenState extends State<PPH21Screen> {
  final _api = ApiService();
  List<Pph21Model> _data = [];
  List<EmployeeModel> _employees = [];
  bool _loading = true;

  late String _month;
  late String _year;
  int? _expandedId;
  Pph21Model? _editingItem;

  final _gajiBrutoCtrl = TextEditingController();
  final _tunjJabatanCtrl = TextEditingController();
  final _tunjMakanCtrl = TextEditingController();
  final _tunjJhtCtrl = TextEditingController();
  final _thrCtrl = TextEditingController();
  final _iuranCtrl = TextEditingController();
  final _jumlahAnakCtrl = TextEditingController();
  String _selectedEmp = '';
  String _ptkpStatus = 'TK/0';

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
    _gajiBrutoCtrl.dispose();
    _tunjJabatanCtrl.dispose();
    _tunjMakanCtrl.dispose();
    _tunjJhtCtrl.dispose();
    _thrCtrl.dispose();
    _iuranCtrl.dispose();
    _jumlahAnakCtrl.dispose();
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
      final res = await _api.get('/pph21', params: {'periode': p, 'per_page': 50});
      _data = (_extractData(res.data) as List?)?.map((e) => Pph21Model.fromJson(e)).toList() ?? [];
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
    _resetForm();
    _showFormModal();
  }

  void _openEdit(Pph21Model item) {
    _editingItem = item;
    _selectedEmp = item.employeeId.toString();
    _gajiBrutoCtrl.text = item.gajiBruto.toString();
    _tunjJabatanCtrl.text = item.tunjJabatan.toString();
    _tunjMakanCtrl.text = item.tunjMakan.toString();
    _tunjJhtCtrl.text = item.tunjJhtPerusahaan.toString();
    _thrCtrl.text = item.thr.toString();
    _iuranCtrl.text = item.iuranPensiunJht.toString();
    _ptkpStatus = item.ptkpStatus ?? 'TK/0';
    _jumlahAnakCtrl.text = item.jumlahAnak.toString();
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
          constraints: BoxConstraints(
            maxHeight: MediaQuery.of(ctx).size.height * 0.85,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _editingItem != null ? 'Edit PPh 21' : 'Tambah PPh 21',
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
                TextFormField(controller: _gajiBrutoCtrl, decoration: const InputDecoration(labelText: 'Gaji Bruto & Tunjangan', border: OutlineInputBorder(), prefixText: 'Rp '), keyboardType: TextInputType.number),
                const SizedBox(height: 8),
                TextFormField(controller: _tunjJabatanCtrl, decoration: const InputDecoration(labelText: 'Tunj. Jabatan', border: OutlineInputBorder(), prefixText: 'Rp '), keyboardType: TextInputType.number),
                const SizedBox(height: 8),
                TextFormField(controller: _tunjMakanCtrl, decoration: const InputDecoration(labelText: 'Tunj. Makan', border: OutlineInputBorder(), prefixText: 'Rp '), keyboardType: TextInputType.number),
                const SizedBox(height: 8),
                TextFormField(controller: _tunjJhtCtrl, decoration: const InputDecoration(labelText: 'Tunj. JHT Perusahaan', border: OutlineInputBorder(), prefixText: 'Rp '), keyboardType: TextInputType.number),
                const SizedBox(height: 8),
                TextFormField(controller: _thrCtrl, decoration: const InputDecoration(labelText: 'THR (jika ada)', border: OutlineInputBorder(), prefixText: 'Rp '), keyboardType: TextInputType.number),
                const SizedBox(height: 8),
                TextFormField(controller: _iuranCtrl, decoration: const InputDecoration(labelText: 'Iuran Pensiun / JHT Pegawai', border: OutlineInputBorder(), prefixText: 'Rp '), keyboardType: TextInputType.number),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: _ptkpStatus,
                  decoration: const InputDecoration(labelText: 'PTKP', border: OutlineInputBorder()),
                  items: PphUtil.ptkpOptions.map((p) => DropdownMenuItem(value: p, child: Text(p))).toList(),
                  onChanged: (v) => setModalState(() => _ptkpStatus = v ?? 'TK/0'),
                ),
                const SizedBox(height: 8),
                TextFormField(controller: _jumlahAnakCtrl, decoration: const InputDecoration(labelText: 'Jumlah Anak (untuk PTKP)', border: OutlineInputBorder()), keyboardType: TextInputType.number),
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

  void _resetForm() {
    _selectedEmp = '';
    _gajiBrutoCtrl.clear();
    _tunjJabatanCtrl.clear();
    _tunjMakanCtrl.clear();
    _tunjJhtCtrl.clear();
    _thrCtrl.clear();
    _iuranCtrl.clear();
    _ptkpStatus = 'TK/0';
    _jumlahAnakCtrl.text = '0';
  }

  Future<void> _handleSave() async {
    if (_selectedEmp.isEmpty) {
      _showSnackbar('Pilih karyawan');
      return;
    }
    final payload = {
      'employee_id': int.parse(_selectedEmp),
      'periode': '$_year-$_month',
      'gaji_bruto': double.tryParse(_gajiBrutoCtrl.text) ?? 0,
      'tunj_jabatan': double.tryParse(_tunjJabatanCtrl.text) ?? 0,
      'tunj_makan': double.tryParse(_tunjMakanCtrl.text) ?? 0,
      'tunj_jht_perusahaan': double.tryParse(_tunjJhtCtrl.text) ?? 0,
      'thr': double.tryParse(_thrCtrl.text) ?? 0,
      'iuran_pensiun_jht': double.tryParse(_iuranCtrl.text) ?? 0,
      'ptkp_status': _ptkpStatus,
      'jumlah_anak': int.tryParse(_jumlahAnakCtrl.text) ?? 0,
    };
    try {
      if (_editingItem != null) {
        await _api.put('/pph21/${_editingItem!.id}', data: payload);
      } else {
        await _api.post('/pph21', data: payload);
      }
      _fetchData();
    } catch (e) {
      _showSnackbar(ApiService.extractErrorMessage(e));
    }
  }

  void _confirmDelete(Pph21Model item) {
    showDialog(context: context, builder: (ctx) => AlertDialog(
      title: const Text('Hapus PPh 21'),
      content: const Text('Yakin ingin menghapus?'),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Batal')),
        TextButton(onPressed: () async {
          Navigator.pop(ctx);
          try { await _api.delete('/pph21/${item.id}'); _fetchData(); } catch (_) {}
        }, child: const Text('Hapus', style: TextStyle(color: Colors.red))),
      ],
    ));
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
                      ? const EmptyState(title: 'Belum ada data PPh 21', subtitle: 'Tekan + untuk menambah')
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
          border: Border.all(color: const Color(0xFF1E88E5)),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Text(label, style: const TextStyle(color: Color(0xFF1E88E5), fontWeight: FontWeight.w600)),
      ),
    );
  }

  Widget _buildCard(Pph21Model item) {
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
              Row(
                children: [
                  Expanded(child: Text(empName, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1)))),
                  Text(isExpanded ? '\u25B2' : '\u25BC', style: const TextStyle(fontSize: 12, color: Colors.grey)),
                ],
              ),
              const Divider(height: 16),
              Row(children: [
                Expanded(child: _infoCol('Gaji Bruto', FormatUtil.formatRupiah(item.gajiBruto))),
                Expanded(child: _infoCol('Netto Setahun', FormatUtil.formatRupiah(item.penghasilanNettoSetahun), align: TextAlign.right)),
              ]),
              const SizedBox(height: 8),
              Row(children: [
                Expanded(child: Row(children: [
                  const Text('PTKP: ', style: TextStyle(fontSize: 13, color: Colors.grey)),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    decoration: BoxDecoration(color: const Color(0xFFE8F5E9), borderRadius: BorderRadius.circular(12)),
                    child: Text(item.ptkpStatus ?? '-', style: const TextStyle(fontSize: 11, color: Color(0xFF2E7D32))),
                  ),
                ])),
                Expanded(child: _infoCol('PKP', FormatUtil.formatRupiah(item.pkp), align: TextAlign.right)),
              ]),
              const Divider(height: 16),
              Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                const Text('PPh Terutang', style: TextStyle(fontSize: 13)),
                Text(FormatUtil.formatRupiah(item.totalPphTerutang), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.red)),
              ]),
              Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                const Text('PPh Per Bulan', style: TextStyle(fontSize: 13)),
                Text(FormatUtil.formatRupiah(item.pphPerbulan), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF1E88E5))),
              ]),
              if (isExpanded) ...[
                const Divider(height: 16),
                const Text('Perhitungan Lengkap', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                _detailRow('Gaji Bruto', FormatUtil.formatRupiah(item.gajiBruto)),
                _detailRow('Biaya Jabatan', FormatUtil.formatRupiah(item.biayaJabatan)),
                _detailRow('Netto Bulanan', FormatUtil.formatRupiah(item.penghasilanNettoBulan)),
                _detailRow('Netto Setahun', FormatUtil.formatRupiah(item.penghasilanNettoSetahun)),
                _detailRow('PTKP (${item.ptkpStatus ?? 'TK/0'})', FormatUtil.formatRupiah(item.ptkp)),
                _detailRow('PKP', FormatUtil.formatRupiah(item.pkp)),
                const Divider(height: 12),
                const Text('Lapisan Progresif', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                if (item.pphLapisan1 > 0) _layerRow('5% x Lapisan 1 (sd 60jt)', item.pphLapisan1),
                if (item.pphLapisan2 > 0) _layerRow('15% x Lapisan 2 (60-250jt)', item.pphLapisan2),
                if (item.pphLapisan3 > 0) _layerRow('25% x Lapisan 3 (250-500jt)', item.pphLapisan3),
                if (item.pphLapisan4 > 0) _layerRow('30% x Lapisan 4 (>500jt)', item.pphLapisan4),
                const Divider(height: 12),
                _detailRow('Total PPh Terutang', FormatUtil.formatRupiah(item.totalPphTerutang), bold: true, color: Colors.red),
                _detailRow('PPh Per Bulan', FormatUtil.formatRupiah(item.pphPerbulan), bold: true, color: const Color(0xFF1E88E5)),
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

  Widget _infoCol(String label, String value, {TextAlign align = TextAlign.start}) {
    return Column(
      crossAxisAlignment: align == TextAlign.right ? CrossAxisAlignment.end : CrossAxisAlignment.start,
      children: [
        Text(label, style: const TextStyle(fontSize: 12, color: Colors.grey)),
        Text(value, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
      ],
    );
  }

  Widget _detailRow(String label, String value, {bool bold = false, Color? color}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 8),
      child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        Text(label, style: TextStyle(fontSize: 13, fontWeight: bold ? FontWeight.bold : FontWeight.normal)),
        Text(value, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: color)),
      ]),
    );
  }

  Widget _layerRow(String label, double value) {
    return Container(
      margin: const EdgeInsets.only(bottom: 4),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      decoration: BoxDecoration(color: Colors.grey[50], borderRadius: BorderRadius.circular(6)),
      child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        Text(label, style: const TextStyle(fontSize: 13)),
        Text(FormatUtil.formatRupiah(value), style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
      ]),
    );
  }
}
