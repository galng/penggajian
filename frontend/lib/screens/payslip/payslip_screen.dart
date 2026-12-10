import 'package:flutter/material.dart';
import 'package:penggajian/models/payslip.dart';
import 'package:penggajian/models/employee.dart';
import 'package:penggajian/services/api_service.dart';
import 'package:penggajian/widgets/common_widgets.dart';
import 'package:penggajian/utils/format_util.dart';

class PaySlipScreen extends StatefulWidget {
  const PaySlipScreen({super.key});

  @override
  State<PaySlipScreen> createState() => _PaySlipScreenState();
}

class _PaySlipScreenState extends State<PaySlipScreen> {
  final _api = ApiService();
  List<EmployeeModel> _employees = [];
  EmployeeModel? _selectedEmployee;
  PaySlipModel? _slip;
  bool _loading = true;
  bool _loadingSlip = false;

  late String _month;
  late String _year;

  static const _tunjanganLabels = {
    'fungsional': 'Fungsional',
    'komunikasi': 'Komunikasi / Internet',
    'struktural': 'Struktural',
    'jobdesc': 'Job Desc',
    'kendaraan': 'Kendaraan / Maintenance',
    'pendidikan': 'J. Pendidikan',
    'masakerja': 'Masa Kerja',
    'insentif': 'Insentive',
    'makan': 'Makan & Transport',
    'pph': 'PPH',
    'jamsostek': 'JAMSOSTEK',
  };

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    _month = now.month.toString().padLeft(2, '0');
    _year = now.year.toString();
    _fetchEmployees();
  }

  Future<void> _fetchEmployees() async {
    try {
      final res = await _api.get('/employees', params: {'per_page': 100});
      final data = _extractData(res.data);
      _employees = (data is List ? data : []).map((e) => EmployeeModel.fromJson(e)).toList();
    } catch (_) {} finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _fetchSlip() async {
    if (_selectedEmployee == null) return;
    setState(() => _loadingSlip = true);
    try {
      final p = '$_year-$_month';
      final res = await _api.get('/payrolls/slip', params: {
        'employee_id': _selectedEmployee!.id,
        'periode': p,
      });
      final data = res.data['data'] ?? res.data;
      _slip = PaySlipModel.fromJson(data is Map<String, dynamic> ? data : {});
    } catch (_) {
      _slip = null;
    } finally {
      if (mounted) setState(() => _loadingSlip = false);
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

  List<Map<String, dynamic>> _getPendapatanList() {
    if (_slip == null || _slip!.detailPendapatan == null) return [];
    final dp = _slip!.detailPendapatan!;
    final items = <Map<String, dynamic>>[];
    if (dp.gajiPokok > 0) items.add({'label': 'Gaji Pokok / Honor', 'value': dp.gajiPokok});
    for (final entry in _tunjanganLabels.entries) {
      double val = 0;
      switch (entry.key) {
        case 'fungsional': val = dp.tunjFungsional; break;
        case 'komunikasi': val = dp.tunjKomunikasi; break;
        case 'struktural': val = dp.tunjStruktural; break;
        case 'jobdesc': val = dp.tunjJobdesc; break;
        case 'kendaraan': val = dp.tunjKendaraan; break;
        case 'pendidikan': val = dp.tunjPendidikan; break;
        case 'masakerja': val = dp.tunjMasakerja; break;
        case 'insentif': val = dp.tunjInsentif; break;
        case 'makan': val = dp.tunjMakan; break;
        case 'pph': val = dp.tunjPph; break;
        case 'jamsostek': val = dp.tunjJamsostek; break;
      }
      if (val > 0) items.add({'label': entry.value, 'value': val});
    }
    if (dp.totalBruto > 0) items.add({'label': 'Total Bruto', 'value': dp.totalBruto, 'bold': true, 'color': const Color(0xFF1E88E5)});
    if (dp.tunjMakanAbsensi > 0) items.add({'label': 'Tunj. Makan (Absensi)', 'value': dp.tunjMakanAbsensi});
    if (dp.transportAbsensi > 0) items.add({'label': 'Transport (Absensi)', 'value': dp.transportAbsensi});
    if (dp.insentifDeposito > 0) items.add({'label': 'Insentif Depo', 'value': dp.insentifDeposito});
    if (dp.lembur > 0) items.add({'label': 'Lembur', 'value': dp.lembur});
    return items;
  }

  List<Map<String, dynamic>> _getPotonganList() {
    if (_slip == null || _slip!.detailPotongan == null) return [];
    final dp = _slip!.detailPotongan!;
    final items = <Map<String, dynamic>>[];
    if (dp.potAngsuran > 0) items.add({'label': 'Angsuran Pinjaman', 'value': dp.potAngsuran});
    if (dp.potPph > 0) items.add({'label': 'Pot. PPh', 'value': dp.potPph});
    if (dp.potBpjs > 0) items.add({'label': 'Pot. BPJS', 'value': dp.potBpjs});
    if (dp.bpjsPegawai > 0) items.add({'label': 'BPJS Pegawai', 'value': dp.bpjsPegawai});
    if (dp.pphPerbulan > 0) items.add({'label': 'PPh 21', 'value': dp.pphPerbulan});
    if (dp.angsuranPinjaman > 0) items.add({'label': 'Angsuran Pinjaman', 'value': dp.angsuranPinjaman});
    if (dp.jhtPegawai > 0) items.add({'label': 'JHT Pegawai (2%)', 'value': dp.jhtPegawai});
    if (dp.jpPegawai > 0) items.add({'label': 'JP Pegawai (1%)', 'value': dp.jpPegawai});
    return items;
  }

  @override
  Widget build(BuildContext context) {
    final months = FormatUtil.getMonthOptions();
    final years = FormatUtil.getYearOptions();
    final totalPendapatan = _slip?.totalPendapatan ?? 0;
    final totalPotongan = _slip?.totalPotongan ?? 0;
    final gajiBersih = _slip?.gajiBersih ?? 0;
    final empName = _selectedEmployee?.displayName ?? '';

    return Scaffold(
      backgroundColor: const Color(0xFFF5F5F5),
      body: _loading
          ? const LoadingOverlay()
          : Column(
              children: [
                Container(
                  padding: const EdgeInsets.all(12),
                  color: Colors.white,
                  child: Wrap(
                    spacing: 8,
                    runSpacing: 4,
                    children: [
                      _buildDropdown(empName.isEmpty ? 'Pilih Karyawan' : empName, () {
                        showMenu(context: context, position: const RelativeRect.fromLTRB(50, 100, 50, 100),
                          items: _employees.map((e) => PopupMenuItem(
                            value: e.id, child: Text(e.displayName),
                            onTap: () => setState(() { _selectedEmployee = e; _fetchSlip(); }),
                          )).toList(), elevation: 2,
                        );
                      }, expanded: true),
                      _buildDropdown(months.firstWhere((m) => m['value'] == _month)['label']!, () {
                        showMenu(context: context, position: const RelativeRect.fromLTRB(50, 100, 50, 100),
                          items: months.map((m) => PopupMenuItem(
                            value: m['value'], child: Text(m['label']!),
                            onTap: () => setState(() { _month = m['value']!; if (_selectedEmployee != null) _fetchSlip(); }),
                          )).toList(), elevation: 2,
                        );
                      }),
                      _buildDropdown(_year, () {
                        showMenu(context: context, position: const RelativeRect.fromLTRB(50, 100, 50, 100),
                          items: years.map((y) => PopupMenuItem(
                            value: y, child: Text(y),
                            onTap: () => setState(() { _year = y; if (_selectedEmployee != null) _fetchSlip(); }),
                          )).toList(), elevation: 2,
                        );
                      }),
                    ],
                  ),
                ),
                Expanded(
                  child: _loadingSlip
                      ? const LoadingOverlay(message: 'Memuat slip gaji...')
                      : _selectedEmployee == null
                          ? const EmptyState(title: 'Pilih karyawan untuk melihat slip gaji')
                          : _slip == null
                              ? const EmptyState(title: 'Data slip gaji tidak tersedia')
                              : SingleChildScrollView(
                                  padding: const EdgeInsets.all(12),
                                  child: ConstrainedBox(
                                    constraints: const BoxConstraints(maxWidth: 600),
                                    child: Card(
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(8),
                                        side: const BorderSide(color: Color(0xFF0D47A1)),
                                      ),
                                      child: Padding(
                                        padding: const EdgeInsets.all(20),
                                        child: Column(
                                          children: [
                                            const Text('PT. PENGGAJIAN INDONESIA',
                                              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1), letterSpacing: 1)),
                                            const Text('SLIP GAJI',
                                              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                                            const Divider(thickness: 2, color: Color(0xFF0D47A1), height: 24),
                                            _infoRow('NIK', ': ${_selectedEmployee?.nik ?? '-'}'),
                                            _infoRow('Nama', ': $empName'),
                                            _infoRow('Grade', ': ${_selectedEmployee?.grade ?? '-'}'),
                                            _infoRow('Status', ': ${_selectedEmployee?.employmentStatus ?? '-'}'),
                                            _infoRow('Periode', ': ${FormatUtil.getPeriodeLabel('$_year-$_month')}'),
                                            const Divider(thickness: 2, color: Color(0xFF0D47A1), height: 24),
                                            Row(
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              children: [
                                                Expanded(child: _buildSlipSection('PENDAPATAN', _getPendapatanList(), totalPendapatan, const Color(0xFF1E88E5))),
                                                const VerticalDivider(width: 8, thickness: 1, color: Color(0xFF0D47A1)),
                                                Expanded(child: _buildSlipSection('POTONGAN', _getPotonganList(), totalPotongan, Colors.red)),
                                              ],
                                            ),
                                            const Divider(thickness: 2, color: Color(0xFF0D47A1), height: 24),
                                            Container(
                                              width: double.infinity,
                                              padding: const EdgeInsets.all(12),
                                              decoration: BoxDecoration(
                                                color: const Color(0xFFF5F5F5),
                                                borderRadius: BorderRadius.circular(6),
                                              ),
                                              child: Column(children: [
                                                _summaryRow('Total Gaji', FormatUtil.formatRupiah(totalPendapatan)),
                                                _summaryRow('Total Potongan', FormatUtil.formatRupiah(totalPotongan), color: Colors.red),
                                                const Divider(),
                                                _summaryRow('GAJI BERSIH', FormatUtil.formatRupiah(gajiBersih), bold: true, color: const Color(0xFF1E88E5)),
                                              ]),
                                            ),
                                            const SizedBox(height: 24),
                                            Row(mainAxisAlignment: MainAxisAlignment.spaceAround, children: [
                                              _signatureCol('Diserahkan'),
                                              _signatureCol('Mengetahui'),
                                              _signatureCol('Penerima'),
                                            ]),
                                            const SizedBox(height: 16),
                                            SizedBox(
                                              width: double.infinity,
                                              child: ElevatedButton.icon(
                                                onPressed: () => _exportPdf(context),
                                                icon: const Icon(Icons.picture_as_pdf, size: 18),
                                                label: const Text('Export PDF'),
                                                style: ElevatedButton.styleFrom(
                                                  backgroundColor: const Color(0xFFE53935),
                                                  foregroundColor: Colors.white,
                                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                                                ),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                ),
              ],
            ),
    );
  }

  Widget _buildDropdown(String label, VoidCallback onTap, {bool expanded = false}) {
    return InkWell(
      onTap: onTap,
      child: Container(
        constraints: expanded ? const BoxConstraints(minWidth: 140) : null,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: const Color(0xFFE3F2FD),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Text(label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Color(0xFF1E88E5))),
      ),
    );
  }

  Widget _infoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(children: [
        SizedBox(width: 70, child: Text(label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600))),
        Expanded(child: Text(value, style: const TextStyle(fontSize: 13))),
      ]),
    );
  }

  Widget _buildSlipSection(String title, List<Map<String, dynamic>> items, double total, Color totalColor) {
    return Column(children: [
      Text(title, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1))),
      const Divider(height: 12),
      ...items.map((item) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 2),
        child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          Expanded(child: Text(item['label'], style: const TextStyle(fontSize: 12))),
          Text(FormatUtil.formatRupiah(item['value']),
            style: TextStyle(fontSize: 12, fontWeight: item['bold'] == true ? FontWeight.bold : FontWeight.w600,
              color: item['color'])),
        ]),
      )),
      const Divider(),
      Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        const Text('Total', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
        Text(FormatUtil.formatRupiah(total), style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: totalColor)),
      ]),
    ]);
  }

  Widget _summaryRow(String label, String value, {bool bold = false, Color? color}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        Text(label, style: TextStyle(fontSize: bold ? 16 : 13, fontWeight: bold ? FontWeight.bold : FontWeight.normal, color: color)),
        Text(value, style: TextStyle(fontSize: bold ? 18 : 13, fontWeight: FontWeight.bold, color: color)),
      ]),
    );
  }

  void _exportPdf(BuildContext context) {
    if (_selectedEmployee == null) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Fitur export PDF akan tersedia setelah instalasi package pdf.')),
    );
    // TODO: Implement PDF generation with printing/pdf package
    // final pdf = pw.Document();
    // pdf.addPage(pw.Page(build: (pw.Context ctx) => _buildPdfContent()));
    // await pdf.save();
  }

  Widget _signatureCol(String label) {
    return Column(children: [
      Text(label, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
      const SizedBox(height: 8),
      Container(height: 50, width: 80, decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Colors.black)))),
      const SizedBox(height: 4),
      const Text('(........................)', style: TextStyle(fontSize: 11, color: Colors.grey)),
    ]);
  }
}
