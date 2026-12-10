import 'package:flutter/material.dart';
import 'package:penggajian/models/salary_group.dart';
import 'package:penggajian/models/employee.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';
import 'package:penggajian/utils/format_util.dart';

class SalaryScreen extends StatefulWidget {
  const SalaryScreen({super.key});

  @override
  State<SalaryScreen> createState() => _SalaryScreenState();
}

class _SalaryScreenState extends State<SalaryScreen> {
  final _api = ApiService();
  List<SalaryGroupModel> _salaries = [];
  List<EmployeeModel> _employees = [];
  bool _loading = true;
  bool _refreshing = false;

  late String _month;
  late String _year;
  String _search = '';

  bool _showModal = false;
  SalaryGroupModel? _editingItem;
  final _formKeys = GlobalKey<FormState>();
  final Map<String, TextEditingController> _controllers = {};
  String _selectedPositionName = '';

  final _tunjanganFields = [
    ('tunj_fungsional', 'Fungsional'),
    ('tunj_komunikasi', 'Komunikasi / Internet'),
    ('tunj_struktural', 'Struktural'),
    ('tunj_jobdesc', 'Job Desc'),
    ('tunj_kendaraan', 'Kendaraan / Maintenance'),
    ('tunj_pendidikan', 'J. Pendidikan'),
    ('tunj_masakerja', 'Masa Kerja'),
    ('tunj_insentif', 'Insentive'),
    ('tunj_makan', 'Makan & Transport'),
    ('tunj_pph', 'PPH'),
    ('tunj_jamsostek', 'JAMSOSTEK'),
  ];

  final _potonganFields = [
    ('pot_angsuran', 'Angsuran Pinjaman'),
    ('pot_pph', 'Pot. PPh'),
    ('pot_bpjs', 'Pot. BPJS'),
    ('bpjs_pegawai', 'BPJS Pegawai'),
  ];

  int? _expandedId;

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
    for (final c in _controllers.values) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _fetchEmployees() async {
    try {
      final res = await _api.get('/employees', params: {'per_page': 100});
      final data = _extractData(res.data);
      _employees = (data is List ? data : []).map((e) => EmployeeModel.fromJson(e)).toList();
    } catch (_) {}
  }

  Future<void> _fetchData() async {
    try {
      final p = '$_year-$_month';
      final res = await _api.get('/salary-groups', params: {'periode': p, 'per_page': 50});
      final data = _extractData(res.data);
      _salaries = (data is List ? data : []).map((e) => SalaryGroupModel.fromJson(e)).toList();
    } catch (_) {} finally {
      if (mounted) setState(() { _loading = false; _refreshing = false; });
    }
  }

  List<SalaryGroupModel> get _filtered {
    if (_search.isEmpty) return _salaries;
    final q = _search.toLowerCase();
    return _salaries.where((s) {
      final emp = s.employee;
      return (emp?.nik ?? '').toLowerCase().contains(q) ||
          (emp?.displayName ?? '').toLowerCase().contains(q);
    }).toList();
  }

  void _openAdd() {
    _editingItem = null;
    _selectedPositionName = '';
    _initFormControllers(null);
    _showFormModal();
  }

  void _openEdit(SalaryGroupModel item) {
    _editingItem = item;
    _initFormControllers(item);
    _showFormModal();
  }

  void _showFormModal() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
      ),
      builder: (ctx) => _buildFormModal(),
    );
  }

  Widget _buildFormModal() {
    return StatefulBuilder(
      builder: (ctx, setModalState) {
        String localEmp = _controllers['employee_id']?.text ?? '';
        return Container(
          padding: EdgeInsets.only(
            bottom: MediaQuery.of(ctx).viewInsets.bottom,
            left: 20, right: 20, top: 20,
          ),
          constraints: BoxConstraints(
            maxHeight: MediaQuery.of(ctx).size.height * 0.85,
          ),
          child: Form(
            key: _formKeys,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _editingItem != null ? 'Edit Gaji' : 'Tambah Gaji',
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1)),
                  ),
                  const SizedBox(height: 16),
                    if (_selectedPositionName.isNotEmpty && _editingItem == null)
                      Container(
                        padding: const EdgeInsets.all(8),
                        margin: const EdgeInsets.only(bottom: 8),
                        decoration: BoxDecoration(
                          color: const Color(0xFFE3F2FD),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Row(
                          children: [
                            const Icon(Icons.info_outline, size: 14, color: Color(0xFF1565C0)),
                            const SizedBox(width: 6),
                            Expanded(
                              child: Text(
                                'Default dari jabatan: $_selectedPositionName — nilai bisa diubah',
                                style: const TextStyle(fontSize: 11, color: Color(0xFF1565C0)),
                              ),
                            ),
                          ],
                        ),
                      ),
                    DropdownButtonFormField<int>(
                      value: int.tryParse(localEmp),
                      decoration: const InputDecoration(
                        labelText: 'Pilih Karyawan',
                        border: OutlineInputBorder(),
                      ),
                      items: _employees.map((e) => DropdownMenuItem(
                        value: e.id,
                        child: Text('${e.displayName} (${e.nik ?? ''})'),
                      )).toList(),
                      onChanged: (v) {
                        _controllers['employee_id']!.text = v.toString();
                        setModalState(() => localEmp = v.toString());
                        if (_editingItem == null) {
                          final emp = _employees.where((e) => e.id == v).firstOrNull;
                          final pos = emp?.jobPosition;
                          if (pos != null) {
                            _controllers['gaji_pokok']!.text = pos.gajiPokok.toString();
                            for (final f in _tunjanganFields) {
                              _controllers[f.$1]?.text = _getPositionFieldValue(pos, f.$1);
                            }
                            for (final f in _potonganFields) {
                              _controllers[f.$1]?.text = _getPositionFieldValue(pos, f.$1);
                            }
                            _selectedPositionName = pos.nama;
                            setModalState(() {});
                          }
                        }
                      },
                    ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _controllers['gaji_pokok'],
                    decoration: const InputDecoration(
                      labelText: 'Gaji Pokok / Honor',
                      border: OutlineInputBorder(),
                      prefixText: 'Rp ',
                    ),
                    keyboardType: TextInputType.number,
                  ),
                  const SizedBox(height: 8),
                  const Text('TUNJANGAN', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1))),
                  ..._tunjanganFields.map((f) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: TextFormField(
                      controller: _controllers[f.$1],
                      decoration: InputDecoration(
                        labelText: f.$2,
                        border: const OutlineInputBorder(),
                        prefixText: 'Rp ',
                      ),
                      keyboardType: TextInputType.number,
                    ),
                  )),
                  const SizedBox(height: 4),
                  const Text('POTONGAN', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1))),
                  ..._potonganFields.map((f) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: TextFormField(
                      controller: _controllers[f.$1],
                      decoration: InputDecoration(
                        labelText: f.$2,
                        border: const OutlineInputBorder(),
                        prefixText: 'Rp ',
                      ),
                      keyboardType: TextInputType.number,
                    ),
                  )),
                  const SizedBox(height: 8),
                  TextFormField(
                    controller: _controllers['notes'],
                    decoration: const InputDecoration(
                      labelText: 'Catatan',
                      border: OutlineInputBorder(),
                    ),
                    maxLines: 2,
                  ),
                  const SizedBox(height: 16),
                  Row(children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () => Navigator.pop(ctx),
                        child: const Text('Batal'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: ElevatedButton(
                        onPressed: () {
                          Navigator.pop(ctx);
                          _handleSave();
                        },
                        child: const Text('Simpan'),
                      ),
                    ),
                  ]),
                  const SizedBox(height: 16),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  void _initFormControllers(SalaryGroupModel? item) {
    _controllers.clear();
    final keys = ['employee_id', 'gaji_pokok', 'notes'] +
        _tunjanganFields.map((f) => f.$1).toList() +
        _potonganFields.map((f) => f.$1).toList();
    for (final key in keys) {
      final val = item != null ? _getFieldValue(item, key) : '';
      _controllers[key] = TextEditingController(text: val);
    }
  }

  String _getFieldValue(SalaryGroupModel item, String key) {
    switch (key) {
      case 'employee_id': return item.employeeId.toString();
      case 'gaji_pokok': return item.gajiPokok.toString();
      case 'notes': return item.notes ?? '';
      case 'tunj_fungsional': return item.tunjFungsional.toString();
      case 'tunj_komunikasi': return item.tunjKomunikasi.toString();
      case 'tunj_struktural': return item.tunjStruktural.toString();
      case 'tunj_jobdesc': return item.tunjJobdesc.toString();
      case 'tunj_kendaraan': return item.tunjKendaraan.toString();
      case 'tunj_pendidikan': return item.tunjPendidikan.toString();
      case 'tunj_masakerja': return item.tunjMasakerja.toString();
      case 'tunj_insentif': return item.tunjInsentif.toString();
      case 'tunj_makan': return item.tunjMakan.toString();
      case 'tunj_pph': return item.tunjPph.toString();
      case 'tunj_jamsostek': return item.tunjJamsostek.toString();
      case 'pot_angsuran': return item.potAngsuran.toString();
      case 'pot_pph': return item.potPph.toString();
      case 'pot_bpjs': return item.potBpjs.toString();
      case 'bpjs_pegawai': return item.bpjsPegawai.toString();
      default: return '';
    }
  }

  String _getPositionFieldValue(dynamic pos, String key) {
    switch (key) {
      case 'tunj_fungsional': return pos.tunjFungsional.toString();
      case 'tunj_komunikasi': return pos.tunjKomunikasi.toString();
      case 'tunj_struktural': return pos.tunjStruktural.toString();
      case 'tunj_jobdesc': return pos.tunjJobdesc.toString();
      case 'tunj_kendaraan': return pos.tunjKendaraan.toString();
      case 'tunj_pendidikan': return pos.tunjPendidikan.toString();
      case 'tunj_masakerja': return pos.tunjMasakerja.toString();
      case 'tunj_insentif': return pos.tunjInsentif.toString();
      case 'tunj_makan': return pos.tunjMakan.toString();
      case 'tunj_pph': return pos.tunjPph.toString();
      case 'tunj_jamsostek': return pos.tunjJamsostek.toString();
      case 'pot_angsuran': return pos.potAngsuran.toString();
      case 'pot_pph': return pos.potPph.toString();
      case 'pot_bpjs': return pos.potBpjs.toString();
      case 'bpjs_pegawai': return pos.bpjsPegawai.toString();
      default: return '';
    }
  }

  Future<void> _handleSave() async {
    final payload = <String, dynamic>{};
    for (final entry in _controllers.entries) {
      if (entry.key == 'employee_id') {
        payload['employee_id'] = int.tryParse(entry.value.text) ?? 0;
      } else if (entry.key == 'notes') {
        payload['notes'] = entry.value.text;
      } else {
        payload[entry.key] = double.tryParse(entry.value.text) ?? 0;
      }
    }
    payload['periode'] = '$_year-$_month';

    try {
      if (_editingItem != null) {
        await _api.put('/salary-groups/${_editingItem!.id}', data: payload);
      } else {
        await _api.post('/salary-groups', data: payload);
      }
      setState(() => _showModal = false);
      _fetchData();
    } catch (e) {
      if (mounted) _showSnackbar(ApiService.extractErrorMessage(e));
    }
  }

  void _confirmDelete(SalaryGroupModel item) {
    showDialog(context: context, builder: (ctx) => AlertDialog(
      title: const Text('Hapus Gaji'),
      content: Text('Yakin ingin menghapus gaji ${item.employee?.displayName ?? item.employeeId}?'),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Batal')),
        TextButton(onPressed: () async {
          Navigator.pop(ctx);
          try {
            await _api.delete('/salary-groups/${item.id}');
            _fetchData();
          } catch (_) {}
        }, child: const Text('Hapus', style: TextStyle(color: Colors.red))),
      ],
    ));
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

  void _showSnackbar(String msg) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg), duration: const Duration(seconds: 3)));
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
                _buildSearchBar(),
                Expanded(child: RefreshIndicator(
                  onRefresh: () async { _refreshing = true; await _fetchData(); },
                  child: _filtered.isEmpty
                      ? const EmptyState(title: 'Tidak ada data gaji', subtitle: 'Tekan tombol + untuk menambah')
                      : ListView.builder(
                          padding: const EdgeInsets.all(12),
                          itemCount: _filtered.length,
                          itemBuilder: (ctx, i) => _buildCard(_filtered[i]),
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
      child: Row(
        children: [
          _buildDropdown(months.firstWhere((m) => m['value'] == _month)['label']!, () {
            showMenu(context: context, position: const RelativeRect.fromLTRB(100, 100, 100, 100),
              items: months.map((m) => PopupMenuItem(
                value: m['value'], child: Text(m['label']!),
                onTap: () => setState(() { _month = m['value']!; _fetchData(); }),
              )).toList(), elevation: 2,
            );
          }),
          const SizedBox(width: 8),
          _buildDropdown(_year, () {
            showMenu(context: context, position: const RelativeRect.fromLTRB(100, 100, 100, 100),
              items: years.map((y) => PopupMenuItem(
                value: y, child: Text(y),
                onTap: () => setState(() { _year = y; _fetchData(); }),
              )).toList(), elevation: 2,
            );
          }),
        ],
      ),
    );
  }

  Widget _buildDropdown(String label, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(border: Border.all(color: const Color(0xFF1E88E5)), borderRadius: BorderRadius.circular(8)),
        child: Text(label, style: const TextStyle(color: Color(0xFF1E88E5), fontWeight: FontWeight.w600)),
      ),
    );
  }

  Widget _buildSearchBar() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 4, 12, 4),
      child: TextField(
        decoration: InputDecoration(
          hintText: 'Cari karyawan...',
          prefixIcon: const Icon(Icons.search, size: 20),
          filled: true,
          fillColor: Colors.white,
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
          contentPadding: const EdgeInsets.symmetric(vertical: 8),
        ),
        onChanged: (v) => setState(() => _search = v),
      ),
    );
  }

  Widget _buildCard(SalaryGroupModel item) {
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
              if (emp?.nik != null)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  margin: const EdgeInsets.only(top: 4),
                  decoration: BoxDecoration(color: const Color(0xFFE3F2FD), borderRadius: BorderRadius.circular(12)),
                  child: Text(emp!.nik!, style: const TextStyle(fontSize: 11, color: Color(0xFF1565C0))),
                ),
              const Divider(height: 20),
              Row(
                children: [
                  Expanded(child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Gaji Pokok', style: TextStyle(fontSize: 12, color: Colors.grey)),
                      Text(FormatUtil.formatRupiah(item.gajiPokok), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                    ],
                  )),
                  Expanded(child: Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      const Text('Bruto', style: TextStyle(fontSize: 12, color: Colors.grey)),
                      Text(FormatUtil.formatRupiah(item.totalBruto), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF1E88E5))),
                    ],
                  )),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Potongan', style: TextStyle(fontSize: 12, color: Colors.grey)),
                      Text(FormatUtil.formatRupiah(item.totalPotongan), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFFE65100))),
                    ],
                  )),
                  Expanded(child: Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      const Text('Take Home Pay', style: TextStyle(fontSize: 12, color: Colors.grey)),
                      Text(FormatUtil.formatRupiah(item.takeHomePay), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1))),
                    ],
                  )),
                ],
              ),
              if (isExpanded) ...[
                const Divider(height: 20),
                const Text('TUNJANGAN', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                ..._tunjanganFields.map((f) => Padding(
                  padding: const EdgeInsets.symmetric(vertical: 2, horizontal: 8),
                  child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                    Text(f.$2, style: const TextStyle(fontSize: 13)),
                    Text(FormatUtil.formatRupiah(double.tryParse(_getFieldValue(item, f.$1)) ?? 0), style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                  ]),
                )),
                const Divider(height: 16),
                const Text('POTONGAN', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                ..._potonganFields.map((f) => Padding(
                  padding: const EdgeInsets.symmetric(vertical: 2, horizontal: 8),
                  child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                    Text(f.$2, style: const TextStyle(fontSize: 13)),
                    Text(FormatUtil.formatRupiah(double.tryParse(_getFieldValue(item, f.$1)) ?? 0), style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Colors.red)),
                  ]),
                )),
                const Divider(height: 16),
                Row(mainAxisAlignment: MainAxisAlignment.end, children: [
                  OutlinedButton.icon(
                    onPressed: () => _openEdit(item),
                    icon: const Icon(Icons.edit, size: 16),
                    label: const Text('Edit'),
                  ),
                  const SizedBox(width: 8),
                  TextButton.icon(
                    onPressed: () => _confirmDelete(item),
                    icon: const Icon(Icons.delete, size: 16, color: Colors.red),
                    label: const Text('Hapus', style: TextStyle(color: Colors.red)),
                  ),
                ]),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
