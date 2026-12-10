import 'package:flutter/material.dart';
import 'package:penggajian/models/attendance.dart';
import 'package:penggajian/models/employee.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';
import 'package:penggajian/utils/format_util.dart';

class AttendanceScreen extends StatefulWidget {
  const AttendanceScreen({super.key});

  @override
  State<AttendanceScreen> createState() => _AttendanceScreenState();
}

class _AttendanceScreenState extends State<AttendanceScreen> {
  final _api = ApiService();
  List<AttendanceModel> _data = [];
  List<EmployeeModel> _employees = [];
  bool _loading = true;

  late String _month;
  late String _year;
  int? _expandedId;
  AttendanceModel? _editingItem;

  String _selectedEmp = '';
  final _tanggalCtrl = TextEditingController();
  final _checkInCtrl = TextEditingController();
  final _checkOutCtrl = TextEditingController();
  final _mealCtrl = TextEditingController();
  final _transportCtrl = TextEditingController();
  final _keteranganCtrl = TextEditingController();
  String _status = 'hadir';
  bool _isMeal = true;

  final _statusOptions = ['hadir', 'sakit', 'cuti', 'ijin', 'dinas', 'alpha', 'terlambat'];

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
    _tanggalCtrl.dispose();
    _checkInCtrl.dispose();
    _checkOutCtrl.dispose();
    _mealCtrl.dispose();
    _transportCtrl.dispose();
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
      final res = await _api.get('/attendances', params: {'periode': p, 'per_page': 100});
      _data = (_extractData(res.data) as List?)?.map((e) => AttendanceModel.fromJson(e)).toList() ?? [];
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
    _tanggalCtrl.clear();
    _checkInCtrl.clear();
    _checkOutCtrl.clear();
    _mealCtrl.clear();
    _transportCtrl.clear();
    _keteranganCtrl.clear();
    _status = 'hadir';
    _isMeal = true;
    _showFormModal();
  }

  void _openEdit(AttendanceModel item) {
    _editingItem = item;
    _selectedEmp = item.employeeId.toString();
    _tanggalCtrl.text = item.tanggal ?? '';
    _checkInCtrl.text = item.checkIn ?? '';
    _checkOutCtrl.text = item.checkOut ?? '';
    _mealCtrl.text = item.mealAllowanceAmount.toString();
    _transportCtrl.text = item.transportAllowance.toString();
    _keteranganCtrl.text = item.keterangan ?? '';
    _status = item.status ?? 'hadir';
    _isMeal = item.isMealAllowance;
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
                  _editingItem != null ? 'Edit Absensi' : 'Tambah Absensi',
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
                TextFormField(controller: _tanggalCtrl, decoration: const InputDecoration(labelText: 'Tanggal (YYYY-MM-DD)', border: OutlineInputBorder())),
                const SizedBox(height: 8),
                TextFormField(controller: _checkInCtrl, decoration: const InputDecoration(labelText: 'Check In (HH:mm:ss)', border: OutlineInputBorder(), hintText: '08:00:00')),
                const SizedBox(height: 8),
                TextFormField(controller: _checkOutCtrl, decoration: const InputDecoration(labelText: 'Check Out (HH:mm:ss)', border: OutlineInputBorder(), hintText: '17:00:00')),
                const SizedBox(height: 8),
                DropdownButtonFormField<String>(
                  value: _status,
                  decoration: const InputDecoration(labelText: 'Status', border: OutlineInputBorder()),
                  items: _statusOptions.map((s) => DropdownMenuItem(value: s, child: Text(FormatUtil.getStatusLabel(s)))).toList(),
                  onChanged: (v) => setModalState(() => _status = v ?? 'hadir'),
                ),
                const SizedBox(height: 8),
                TextFormField(controller: _mealCtrl, decoration: const InputDecoration(labelText: 'Tunjangan Makan', border: OutlineInputBorder(), prefixText: 'Rp '), keyboardType: TextInputType.number),
                const SizedBox(height: 8),
                TextFormField(controller: _transportCtrl, decoration: const InputDecoration(labelText: 'Transport', border: OutlineInputBorder(), prefixText: 'Rp '), keyboardType: TextInputType.number),
                const SizedBox(height: 8),
                CheckboxListTile(
                  value: _isMeal,
                  onChanged: (v) => setModalState(() => _isMeal = v ?? true),
                  title: const Text('Dapat Tunjangan Makan'),
                  controlAffinity: ListTileControlAffinity.leading,
                  contentPadding: EdgeInsets.zero,
                ),
                const SizedBox(height: 4),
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
    if (_selectedEmp.isEmpty || _tanggalCtrl.text.isEmpty) {
      _showSnackbar('Lengkapi data karyawan dan tanggal');
      return;
    }
    final payload = {
      'employee_id': int.parse(_selectedEmp),
      'tanggal': _tanggalCtrl.text,
      'check_in': _checkInCtrl.text.isEmpty ? null : _checkInCtrl.text,
      'check_out': _checkOutCtrl.text.isEmpty ? null : _checkOutCtrl.text,
      'status': _status,
      'is_meal_allowance': _isMeal,
      'meal_allowance_amount': double.tryParse(_mealCtrl.text) ?? 0,
      'transport_allowance': double.tryParse(_transportCtrl.text) ?? 0,
      'keterangan': _keteranganCtrl.text.isEmpty ? null : _keteranganCtrl.text,
    };
    try {
      if (_editingItem != null) {
        await _api.put('/attendances/${_editingItem!.id}', data: payload);
      } else {
        await _api.post('/attendances', data: payload);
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
                      ? const EmptyState(title: 'Belum ada data absensi')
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

  Widget _buildCard(AttendanceModel item) {
    final isExpanded = _expandedId == item.id;
    final emp = item.employee;

    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      child: InkWell(
        onTap: () => setState(() => _expandedId = isExpanded ? null : item.id),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                Expanded(child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(emp?.displayName ?? '#${item.employeeId}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 2),
                    Text(FormatUtil.formatDate(item.tanggal), style: const TextStyle(fontSize: 13, color: Colors.grey)),
                  ],
                )),
                StatusBadge(item.status ?? ''),
              ]),
              const Divider(height: 16),
              Row(children: [
                Expanded(child: Column(children: [
                  const Text('Check In', style: TextStyle(fontSize: 12, color: Colors.grey)),
                  Text(item.checkIn ?? '-', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                ])),
                Expanded(child: Column(children: [
                  const Text('Check Out', style: TextStyle(fontSize: 12, color: Colors.grey)),
                  Text(item.checkOut ?? '-', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                ])),
              ]),
              const SizedBox(height: 8),
              _row2('Tunjangan Makan', FormatUtil.formatRupiah(item.mealAllowanceAmount)),
              _row2('Transport', FormatUtil.formatRupiah(item.transportAllowance)),
              if (isExpanded) ...[
                if (item.keterangan != null && item.keterangan!.isNotEmpty) ...[
                  const Divider(),
                  Text('Keterangan: ${item.keterangan}', style: const TextStyle(fontSize: 12, fontStyle: FontStyle.italic)),
                ],
                Row(mainAxisAlignment: MainAxisAlignment.end, children: [
                  OutlinedButton.icon(onPressed: () => _openEdit(item), icon: const Icon(Icons.edit, size: 16), label: const Text('Edit')),
                  const SizedBox(width: 8),
                  TextButton.icon(onPressed: () async {
                    try { await _api.delete('/attendances/${item.id}'); _fetchData(); } catch (_) {}
                  }, icon: const Icon(Icons.delete, size: 16, color: Colors.red), label: const Text('Hapus', style: TextStyle(color: Colors.red))),
                ]),
              ],
            ],
          ),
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
