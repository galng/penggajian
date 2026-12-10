import 'package:flutter/material.dart';
import 'package:penggajian/models/audit_log.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';
import 'package:penggajian/utils/format_util.dart';

class AuditLogScreen extends StatefulWidget {
  const AuditLogScreen({super.key});

  @override
  State<AuditLogScreen> createState() => _AuditLogScreenState();
}

class _AuditLogScreenState extends State<AuditLogScreen> {
  final ApiService _api = ApiService();
  List<AuditLogModel> _logs = [];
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
      final res = await _api.get('/audit-logs', params: {'limit': 50});
      dynamic data = res.data['data'];
      if (data is Map && data.containsKey('data')) data = data['data'];
      final list = (data is List ? data : []);
      _logs = list.map((e) => AuditLogModel.fromJson(e)).toList();
    } catch (e) {
      _error = ApiService.extractErrorMessage(e);
    }
    if (mounted) setState(() { _isLoading = false; });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Audit Log')),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_isLoading) return const LoadingOverlay();
    if (_error != null) return ErrorView(_error!, onRetry: _loadData);
    if (_logs.isEmpty) return const EmptyState(title: 'Belum ada log aktivitas');
    return RefreshIndicator(
      onRefresh: _loadData,
      child: ListView.builder(
        padding: const EdgeInsets.all(12),
        itemCount: _logs.length,
        itemBuilder: (context, i) {
          final log = _logs[i];
          final icon = _iconForAction(log.action);
          return Card(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            margin: const EdgeInsets.only(bottom: 6),
            child: ListTile(
              dense: true,
              leading: CircleAvatar(
                radius: 18,
                backgroundColor: icon.$2.withAlpha(30),
                child: Icon(icon.$1, size: 18, color: icon.$2),
              ),
              title: Text(log.deskripsi ?? log.action ?? '-', style: const TextStyle(fontSize: 13)),
              subtitle: Row(
                children: [
                  if (log.userName != null) Text('${log.userName}  |  ', style: const TextStyle(fontSize: 11)),
                  Text(FormatUtil.formatDate(log.createdAt), style: const TextStyle(fontSize: 11, color: Colors.grey)),
                ],
              ),
              trailing: log.hash != null
                  ? Icon(Icons.verified, size: 16, color: Colors.green[400])
                  : null,
              onTap: () => _showDetail(context, log),
            ),
          );
        },
      ),
    );
  }

  (IconData, Color) _iconForAction(String? aksi) {
    switch (aksi) {
      case 'created': return (Icons.add_circle, Colors.green);
      case 'updated': return (Icons.edit, Colors.orange);
      case 'deleted': return (Icons.delete, Colors.red);
      case 'login': return (Icons.login, Colors.blue);
      case 'logout': return (Icons.logout, Colors.grey);
      case 'verified': return (Icons.verified, Colors.teal);
      case 'approved': return (Icons.thumb_up, Colors.indigo);
      default: return (Icons.info_outline, Colors.grey);
    }
  }

  void _showDetail(BuildContext context, AuditLogModel log) {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(log.deskripsi ?? '-', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const Divider(),
            _detail('Aksi', log.action),
            _detail('Tabel', log.modelType),
            _detail('ID Referensi', '${log.modelId}'),
            _detail('User', log.userName),
            _detail('IP', log.ipAddress),
            _detail('Waktu', FormatUtil.formatDate(log.createdAt)),
            if (log.hash != null) ...[
              const Divider(),
              _detail('Hash', log.hash, mono: true),
              _detail('Previous Hash', log.previousHash, mono: true),
            ],
          ],
        ),
      ),
    );
  }

  Widget _detail(String label, String? value, {bool mono = false}) {
    if (value == null || value.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(width: 120, child: Text('$label:', style: const TextStyle(fontSize: 12, color: Colors.grey))),
          Expanded(child: Text(value, style: TextStyle(fontSize: 12, fontFamily: mono ? 'monospace' : null))),
        ],
      ),
    );
  }
}
