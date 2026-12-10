import 'package:flutter/material.dart';
import 'package:penggajian/models/position.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';
import 'package:penggajian/utils/format_util.dart';

class PositionScreen extends StatefulWidget {
  const PositionScreen({super.key});

  @override
  State<PositionScreen> createState() => _PositionScreenState();
}

class _PositionScreenState extends State<PositionScreen> {
  final _api = ApiService();
  List<PositionModel> _positions = [];
  bool _loading = true;
  String _search = '';

  @override
  void initState() {
    super.initState();
    _fetchData();
  }

  Future<void> _fetchData() async {
    try {
      final res = await _api.get('/positions', params: {'per_page': 50});
      final data = _extractData(res.data);
      _positions = (data is List ? data : []).map((e) => PositionModel.fromJson(e)).toList();
    } catch (_) {} finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  List<PositionModel> get _filtered {
    if (_search.isEmpty) return _positions;
    final q = _search.toLowerCase();
    return _positions.where((p) => p.nama.toLowerCase().contains(q)).toList();
  }

  void _openAdd() {
    _showFormModal(null);
  }

  void _openEdit(PositionModel item) {
    _showFormModal(item);
  }

  void _showFormModal(PositionModel? item) {
    final namaCtrl = TextEditingController(text: item?.nama ?? '');
    final gajiCtrl = TextEditingController(text: item?.gajiPokok.toString() ?? '0');
    bool isActive = item?.isActive ?? true;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Container(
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
                  item != null ? 'Edit Jabatan' : 'Tambah Jabatan',
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1)),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: namaCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Nama Jabatan',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: gajiCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Gaji Pokok',
                    border: OutlineInputBorder(),
                    prefixText: 'Rp ',
                  ),
                  keyboardType: TextInputType.number,
                ),
                const SizedBox(height: 12),
                SwitchListTile(
                  title: const Text('Aktif'),
                  value: isActive,
                  onChanged: (v) => setModalState(() => isActive = v),
                  contentPadding: EdgeInsets.zero,
                ),
                const SizedBox(height: 8),
                const Text('Default Komponen Gaji',
                  style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1))),
                const SizedBox(height: 8),
                _buildNumericField(namaCtrl, 'Nama Jabatan', (v) {}),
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
                        _handleSave(item, namaCtrl.text, double.tryParse(gajiCtrl.text) ?? 0, isActive);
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
      ),
    );
  }

  Widget _buildNumericField(TextEditingController ctrl, String label, Function(String) onChanged) {
    return const SizedBox.shrink();
  }

  Future<void> _handleSave(PositionModel? item, String nama, double gajiPokok, bool isActive) async {
    if (nama.trim().isEmpty) return;
    try {
      if (item != null) {
        await _api.put('/positions/${item.id}', data: {
          'nama': nama,
          'gaji_pokok': gajiPokok,
          'is_active': isActive,
        });
      } else {
        await _api.post('/positions', data: {
          'nama': nama,
          'gaji_pokok': gajiPokok,
          'is_active': isActive,
        });
      }
      _fetchData();
    } catch (e) {
      if (mounted) _showSnackbar(ApiService.extractErrorMessage(e));
    }
  }

  void _confirmDelete(PositionModel item) {
    showDialog(context: context, builder: (ctx) => AlertDialog(
      title: const Text('Hapus Jabatan'),
      content: Text('Yakin ingin menghapus jabatan ${item.nama}?'),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Batal')),
        TextButton(onPressed: () async {
          Navigator.pop(ctx);
          try {
            await _api.delete('/positions/${item.id}');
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
      appBar: AppBar(title: const Text('Master Jabatan')),
      body: _loading
          ? const LoadingOverlay()
          : Column(
              children: [
                Padding(
                  padding: const EdgeInsets.all(12),
                  child: TextField(
                    decoration: InputDecoration(
                      hintText: 'Cari jabatan...',
                      prefixIcon: const Icon(Icons.search, size: 20),
                      filled: true,
                      fillColor: Colors.white,
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
                      contentPadding: const EdgeInsets.symmetric(vertical: 8),
                    ),
                    onChanged: (v) => setState(() => _search = v),
                  ),
                ),
                Expanded(child: RefreshIndicator(
                  onRefresh: _fetchData,
                  child: _filtered.isEmpty
                      ? const EmptyState(title: 'Tidak ada data jabatan', subtitle: 'Tekan tombol + untuk menambah')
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

  Widget _buildCard(PositionModel item) {
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(item.nama, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1))),
                  const SizedBox(height: 4),
                  Text('Gaji Pokok: ${FormatUtil.formatRupiah(item.gajiPokok)}', style: const TextStyle(fontSize: 13, color: Colors.grey)),
                  const SizedBox(height: 2),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    decoration: BoxDecoration(
                      color: item.isActive ? const Color(0xFFE8F5E9) : const Color(0xFFFFEBEE),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      item.isActive ? 'Aktif' : 'Nonaktif',
                      style: TextStyle(fontSize: 11, color: item.isActive ? const Color(0xFF2E7D32) : const Color(0xFFC62828)),
                    ),
                  ),
                ],
              ),
            ),
            PopupMenuButton<String>(
              onSelected: (v) {
                if (v == 'edit') _openEdit(item);
                if (v == 'delete') _confirmDelete(item);
              },
              itemBuilder: (ctx) => [
                const PopupMenuItem(value: 'edit', child: Text('Edit')),
                const PopupMenuItem(value: 'delete', child: Text('Hapus', style: TextStyle(color: Colors.red))),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
