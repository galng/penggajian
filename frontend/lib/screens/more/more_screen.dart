import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:penggajian/providers/auth_provider.dart';
import 'package:penggajian/screens/incentive/incentive_screen.dart';
import 'package:penggajian/screens/payslip/payslip_screen.dart';
import 'package:penggajian/screens/employee/employee_screen.dart';
import 'package:penggajian/screens/salary_tier/salary_tier_screen.dart';
import 'package:penggajian/screens/loan/loan_screen.dart';
import 'package:penggajian/screens/audit_log/audit_log_screen.dart';
import 'package:penggajian/screens/pin_setup/pin_setup_screen.dart';
import 'package:penggajian/screens/profile/profile_screen.dart';
import 'package:penggajian/screens/productivity_incentive/productivity_incentive_screen.dart';
import 'package:penggajian/screens/overtime/overtime_screen.dart';
import 'package:penggajian/screens/bpjs/bpjs_screen.dart';
import 'package:penggajian/screens/pph21/pph21_screen.dart';
import 'package:penggajian/screens/settings/settings_screen.dart';

class MoreScreen extends StatelessWidget {
  const MoreScreen({super.key});

  static const _menuItems = [
    MenuItem(id: 'master_pegawai', title: 'Data Pegawai', subtitle: 'Kelola data pegawai', icon: Icons.group, color: Color(0xFF9C27B0)),
    MenuItem(id: 'grade_gaji', title: 'Grade Gaji & Setting', subtitle: 'Master grade, setting & jabatan', icon: Icons.settings, color: Color(0xFFE91E63)),
    MenuItem(id: 'incentive', title: 'Insentif Depo', subtitle: 'Perhitungan insentif depo', icon: Icons.attach_money, color: Color(0xFF4CAF50)),
    MenuItem(id: 'incentif_produktivitas', title: 'Insentif Produktivitas', subtitle: 'Absensi & marketing', icon: Icons.trending_up, color: Color(0xFF00BCD4)),
    MenuItem(id: 'pinjaman', title: 'Pinjaman', subtitle: 'Kelola pinjaman karyawan', icon: Icons.account_balance, color: Color(0xFFFF9800)),
    MenuItem(id: 'slip_gaji', title: 'Slip Gaji', subtitle: 'Lihat slip gaji karyawan', icon: Icons.description, color: Color(0xFF2196F3)),
    MenuItem(id: 'lembur', title: 'Lembur', subtitle: 'Data lembur karyawan', icon: Icons.access_time, color: Color(0xFF673AB7)),
    MenuItem(id: 'bpjs', title: 'BPJS', subtitle: 'BPJS Kesehatan & Ketenagakerjaan', icon: Icons.shield, color: Color(0xFF009688)),
    MenuItem(id: 'pph21', title: 'PPh 21', subtitle: 'Perhitungan PPh 21', icon: Icons.receipt_long, color: Color(0xFF795548)),
    MenuItem(id: 'audit_log', title: 'Audit Log', subtitle: 'Riwayat aktivitas sistem', icon: Icons.history, color: Color(0xFF455A64)),
    MenuItem(id: 'pin', title: 'Pengaturan PIN', subtitle: 'Atur PIN keamanan', icon: Icons.lock, color: Color(0xFF212121)),
    MenuItem(id: 'profil', title: 'Profil', subtitle: 'Lihat dan edit profil', icon: Icons.person, color: Color(0xFF1E88E5)),
    MenuItem(id: 'pengaturan_aplikasi', title: 'Pengaturan Aplikasi', subtitle: 'Logo & favicon aplikasi', icon: Icons.settings, color: Color(0xFF1565C0)),
  ];

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final user = auth.user;
    final isAdmin = user?.role == 'admin' || user?.role == 'superadmin';

    final items = _menuItems.where((item) {
      final restrictedToAdmin = ['master_pegawai', 'grade_gaji', 'pinjaman', 'audit_log', 'pengaturan_aplikasi'];
      if (restrictedToAdmin.contains(item.id) && !isAdmin) return false;
      return true;
    }).toList();

    return Scaffold(
      backgroundColor: const Color(0xFFE3F2FD),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(children: [
                CircleAvatar(
                  radius: 32,
                  backgroundColor: const Color(0xFF1E88E5),
                  child: const Icon(Icons.person, size: 32, color: Colors.white),
                ),
                const SizedBox(height: 12),
                Text(user?.name ?? 'Pengguna', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                const SizedBox(height: 2),
                Text(user?.email ?? '-', style: const TextStyle(fontSize: 14, color: Colors.grey)),
                const SizedBox(height: 6),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                  decoration: BoxDecoration(
                    color: const Color(0xFF1565C0),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Text(user?.role ?? 'Karyawan',
                    style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600)),
                ),
              ]),
            ),
          ),
          const SizedBox(height: 12),
          const Text('Menu', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF0D47A1))),
          const SizedBox(height: 8),
          ...items.map((item) => Card(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            margin: const EdgeInsets.only(bottom: 10),
            child: ListTile(
              leading: Container(
                width: 44, height: 44,
                decoration: BoxDecoration(
                  color: item.color.withAlpha(30),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(item.icon, color: item.color),
              ),
              title: Text(item.title, style: const TextStyle(fontWeight: FontWeight.w600)),
              subtitle: Text(item.subtitle, style: const TextStyle(fontSize: 12, color: Colors.grey)),
              trailing: const Icon(Icons.chevron_right, color: Colors.grey),
              onTap: () => _navigate(context, item.id),
            ),
          )),
          const SizedBox(height: 20),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: () => _confirmLogout(context),
              icon: const Icon(Icons.logout),
              label: const Text('Logout'),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.red,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                padding: const EdgeInsets.symmetric(vertical: 12),
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _navigate(BuildContext context, String id) {
    Widget screen;
    String title;
    switch (id) {
      case 'incentive': screen = const IncentiveScreen(); title = 'Insentif Depo'; break;
      case 'incentif_produktivitas': screen = const ProductivityIncentiveScreen(); title = 'Insentif Produktivitas'; break;
      case 'slip_gaji': screen = const PaySlipScreen(); title = 'Slip Gaji'; break;
      case 'master_pegawai': screen = const EmployeeScreen(); title = 'Data Pegawai'; break;
      case 'grade_gaji': screen = const SalaryTierScreen(); title = 'Grade Gaji & Setting'; break;
      case 'pinjaman': screen = const LoanScreen(); title = 'Pinjaman'; break;
      case 'lembur': screen = const OvertimeScreen(); title = 'Lembur'; break;
      case 'bpjs': screen = const BpjsScreen(); title = 'BPJS'; break;
      case 'pph21': screen = const PPH21Screen(); title = 'PPh 21'; break;
      case 'audit_log': screen = const AuditLogScreen(); title = 'Audit Log'; break;
      case 'pin': screen = const PinSetupScreen(); title = 'Pengaturan PIN'; break;
      case 'profil': screen = const ProfileScreen(); title = 'Profil'; break;
      case 'pengaturan_aplikasi': screen = const SettingsScreen(); title = 'Pengaturan Aplikasi'; break;
      default: return;
    }
    Navigator.push(context, MaterialPageRoute(builder: (_) => Scaffold(
      appBar: AppBar(title: Text(title)),
      body: screen,
    )));
  }

  void _confirmLogout(BuildContext context) {
    showDialog(context: context, builder: (ctx) => AlertDialog(
      title: const Text('Logout'),
      content: const Text('Apakah Anda yakin ingin logout?'),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Batal')),
        TextButton(onPressed: () {
          Navigator.pop(ctx);
          context.read<AuthProvider>().logout();
        }, child: const Text('Logout', style: TextStyle(color: Colors.red))),
      ],
    ));
  }
}

class MenuItem {
  final String id;
  final String title;
  final String subtitle;
  final IconData icon;
  final Color color;

  const MenuItem({
    required this.id,
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.color,
  });
}
