import 'package:flutter/material.dart';
import 'package:penggajian/models/employee.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';

class EmployeeScreen extends StatefulWidget {
  const EmployeeScreen({super.key});

  @override
  State<EmployeeScreen> createState() => _EmployeeScreenState();
}

class _EmployeeScreenState extends State<EmployeeScreen> {
  final ApiService _api = ApiService();
  List<EmployeeModel> _employees = [];
  List<EmployeeModel> _filtered = [];
  bool _isLoading = true;
  String? _error;
  final _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    setState(() { _isLoading = true; _error = null; });
    try {
      final res = await _api.get('/employees');
      dynamic data = res.data['data'];
      if (data is Map && data.containsKey('data')) data = data['data'];
      final list = (data is List ? data : []);
      _employees = list.map((e) => EmployeeModel.fromJson(e)).toList();
      _filtered = List.from(_employees);
    } catch (e) {
      _error = ApiService.extractErrorMessage(e);
    }
    if (mounted) setState(() { _isLoading = false; });
  }

  void _filter(String query) {
    setState(() {
      if (query.isEmpty) {
        _filtered = List.from(_employees);
      } else {
        _filtered = _employees.where((e) =>
          (e.fullName ?? '').toLowerCase().contains(query.toLowerCase()) ||
          (e.nik ?? '').contains(query) ||
          (e.employmentStatus ?? '').toLowerCase().contains(query.toLowerCase())
        ).toList();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Data Pegawai')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(12),
            child: TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: 'Cari NIK, Nama, Status...',
                prefixIcon: const Icon(Icons.search),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                filled: true, fillColor: Colors.white,
                contentPadding: const EdgeInsets.symmetric(vertical: 0, horizontal: 16),
              ),
              onChanged: _filter,
            ),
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
    if (_filtered.isEmpty) return const EmptyState(title: 'Tidak ada pegawai');
    return RefreshIndicator(
      onRefresh: _loadData,
      child: ListView.builder(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        itemCount: _filtered.length,
        itemBuilder: (context, i) {
          final e = _filtered[i];
          return Card(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              leading: CircleAvatar(
                backgroundColor: const Color(0xFFE3F2FD),
                child: Text(
                  (e.fullName ?? '?')[0].toUpperCase(),
                  style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF1565C0)),
                ),
              ),
              title: Text(e.fullName ?? '-', style: const TextStyle(fontWeight: FontWeight.w600)),
              subtitle: Text('${e.nik ?? '-'}  |  ${e.employmentStatus ?? '-'}'),
              trailing: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (e.grade != null)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                      decoration: BoxDecoration(
                        color: const Color(0xFFE8F5E9),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(e.grade!, style: const TextStyle(fontSize: 11, color: Color(0xFF2E7D32))),
                    ),
                  const SizedBox(width: 4),
                  const Icon(Icons.chevron_right, color: Colors.grey),
                ],
              ),
              onTap: () => _showDetail(context, e),
            ),
          );
        },
      ),
    );
  }

  void _showDetail(BuildContext context, EmployeeModel e) {
    // Placeholder for detail/edit screen
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('${e.displayName} - Detail pegawai')),
    );
  }

  void _showForm(BuildContext context) {
    // Placeholder for create/edit form
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Form tambah/edit pegawai')),
    );
  }
}
