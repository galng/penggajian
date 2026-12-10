import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:penggajian/providers/auth_provider.dart';
import 'package:penggajian/providers/settings_provider.dart';
import 'package:penggajian/screens/dashboard/dashboard_screen.dart';
import 'package:penggajian/screens/salary/salary_screen.dart';
import 'package:penggajian/screens/pph21/pph21_screen.dart';
import 'package:penggajian/screens/bpjs/bpjs_screen.dart';
import 'package:penggajian/screens/attendance/attendance_screen.dart';
import 'package:penggajian/screens/overtime/overtime_screen.dart';
import 'package:penggajian/screens/incentive/incentive_screen.dart';
import 'package:penggajian/screens/payslip/payslip_screen.dart';
import 'package:penggajian/screens/employee/employee_screen.dart';
import 'package:penggajian/screens/salary_tier/salary_tier_screen.dart';
import 'package:penggajian/screens/loan/loan_screen.dart';
import 'package:penggajian/screens/audit_log/audit_log_screen.dart';
import 'package:penggajian/screens/pin_setup/pin_setup_screen.dart';
import 'package:penggajian/screens/profile/profile_screen.dart';
import 'package:penggajian/screens/productivity_incentive/productivity_incentive_screen.dart';
import 'package:penggajian/screens/login/login_screen.dart';
import 'package:penggajian/screens/more/more_screen.dart';
import 'package:penggajian/screens/settings/settings_screen.dart';

class App extends StatefulWidget {
  const App({super.key});

  @override
  State<App> createState() => _AppState();
}

class _AppState extends State<App> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<SettingsProvider>().load();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Consumer<AuthProvider>(
      builder: (context, auth, _) {
        if (auth.isLoading) {
          return const MaterialApp(
            home: Scaffold(body: Center(child: CircularProgressIndicator())),
          );
        }
        if (!auth.isAuthenticated) {
          return MaterialApp(
            title: 'Penggajian',
            debugShowCheckedModeBanner: false,
            theme: _buildTheme(),
            home: const LoginScreen(),
          );
        }
        return MaterialApp(
          title: 'Penggajian',
          debugShowCheckedModeBanner: false,
          theme: _buildTheme(),
          home: const MainShell(),
        );
      },
    );
  }

  ThemeData _buildTheme() {
    return ThemeData(
      colorSchemeSeed: const Color(0xFF1E88E5),
      useMaterial3: true,
      appBarTheme: const AppBarTheme(
        backgroundColor: Color(0xFF0D47A1),
        foregroundColor: Colors.white,
        elevation: 2,
      ),
    );
  }
}

class MainShell extends StatefulWidget {
  const MainShell({super.key});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _selectedIndex = 0;

  static const _screens = <Widget>[
    DashboardScreen(),
    SalaryScreen(),
    AttendanceScreen(),
    MoreScreen(),
  ];

  static const _titles = [
    'Dashboard',
    'Penggajian',
    'Absensi',
    'Lainnya',
  ];

  static const _icons = [
    Icons.dashboard_outlined,
    Icons.receipt_outlined,
    Icons.calendar_month_outlined,
    Icons.more_horiz_outlined,
  ];

  void _openScreen(Widget screen, String title) {
    Navigator.push(context, MaterialPageRoute(builder: (_) => Scaffold(
      appBar: AppBar(title: Text(title)),
      body: screen,
    )));
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final user = auth.user;
    final isAdmin = user?.role == 'admin' || user?.role == 'superadmin';
    final isTablet = MediaQuery.of(context).size.width > 720;

    if (isTablet) {
      return Scaffold(
        appBar: AppBar(title: Text(_titles[_selectedIndex])),
        body: Row(
          children: [
            NavigationRail(
              selectedIndex: _selectedIndex,
              onDestinationSelected: (i) => setState(() => _selectedIndex = i),
              labelType: NavigationRailLabelType.all,
              destinations: List.generate(4, (i) => NavigationRailDestination(
                icon: Icon(_icons[i]),
                selectedIcon: Icon(_icons[i], color: const Color(0xFF1E88E5)),
                label: Text(_titles[i], style: const TextStyle(fontSize: 11)),
              )),
            ),
            const VerticalDivider(width: 1),
            Expanded(child: _screens[_selectedIndex]),
          ],
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Consumer<SettingsProvider>(
          builder: (context, settings, _) {
            if (settings.logo != null) {
              return Image.memory(
                _base64ToBytes(settings.logo!),
                height: 28,
                fit: BoxFit.contain,
                errorBuilder: (_, __, ___) => Text(_titles[_selectedIndex]),
              );
            }
            return Text(_titles[_selectedIndex]);
          },
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.account_circle),
            onPressed: () => _openScreen(const ProfileScreen(), 'Profil'),
          ),
        ],
      ),
      drawer: _buildDrawer(context, user, isAdmin),
      body: IndexedStack(
        index: _selectedIndex,
        children: _screens,
      ),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _selectedIndex,
        onTap: (i) => setState(() => _selectedIndex = i),
        type: BottomNavigationBarType.fixed,
        selectedItemColor: const Color(0xFF1E88E5),
        unselectedItemColor: Colors.grey,
        items: List.generate(4, (i) => BottomNavigationBarItem(
          icon: Icon(_icons[i]),
          label: _titles[i],
        )),
      ),
    );
  }

  Uint8List _base64ToBytes(String dataUrl) {
    final parts = dataUrl.split(',');
    if (parts.length > 1) {
      return base64Decode(parts[1]);
    }
    return base64Decode(dataUrl);
  }

  Widget _buildDrawer(BuildContext context, user, bool isAdmin) {
    return Drawer(
      child: ListView(
        padding: EdgeInsets.zero,
        children: [
          DrawerHeader(
            decoration: const BoxDecoration(color: Color(0xFF0D47A1)),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                Consumer<SettingsProvider>(
                  builder: (context, settings, _) {
                    if (settings.logo != null) {
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: Image.memory(
                          _base64ToBytes(settings.logo!),
                          height: 36,
                          fit: BoxFit.contain,
                          errorBuilder: (_, __, ___) => const SizedBox.shrink(),
                        ),
                      );
                    }
                    return const SizedBox.shrink();
                  },
                ),
                CircleAvatar(
                  radius: 28,
                  backgroundColor: Colors.white.withAlpha(30),
                  child: const Icon(Icons.person, size: 32, color: Colors.white),
                ),
                const SizedBox(height: 8),
                Text(user?.name ?? 'Pengguna', style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.bold)),
                Text(user?.email ?? '', style: const TextStyle(color: Colors.white70, fontSize: 12)),
              ],
            ),
          ),
          _drawerItem(Icons.dashboard, 'Dashboard', () => _navigateTo(context, 0)),
          _drawerItem(Icons.receipt, 'Penggajian', () => _navigateTo(context, 1)),
          if (isAdmin) ...[
            const Divider(),
            const Padding(
              padding: EdgeInsets.only(left: 16, top: 8, bottom: 4),
              child: Text('MASTER DATA', style: TextStyle(fontSize: 11, color: Colors.grey, fontWeight: FontWeight.w600)),
            ),
            _drawerItem(Icons.group, 'Data Pegawai', () => _openScreen(const EmployeeScreen(), 'Data Pegawai')),
            _drawerItem(Icons.settings, 'Grade Gaji & Setting', () => _openScreen(const SalaryTierScreen(), 'Grade Gaji & Setting')),
            _drawerItem(Icons.account_balance, 'Pinjaman', () => _openScreen(const LoanScreen(), 'Pinjaman')),
          ],
          const Divider(),
          const Padding(
            padding: EdgeInsets.only(left: 16, top: 8, bottom: 4),
            child: Text('TRANSAKSI', style: TextStyle(fontSize: 11, color: Colors.grey, fontWeight: FontWeight.w600)),
          ),
          _drawerItem(Icons.calendar_month, 'Absensi', () => _navigateTo(context, 2)),
          _drawerItem(Icons.access_time, 'Lembur', () => _openScreen(const OvertimeScreen(), 'Lembur')),
          _drawerItem(Icons.attach_money, 'Insentif Depo', () => _openScreen(const IncentiveScreen(), 'Insentif Depo')),
          _drawerItem(Icons.trending_up, 'Insentif Produktivitas', () => _openScreen(const ProductivityIncentiveScreen(), 'Insentif Produktivitas')),
          _drawerItem(Icons.shield, 'BPJS', () => _openScreen(const BpjsScreen(), 'BPJS')),
          _drawerItem(Icons.receipt_long, 'PPh 21', () => _openScreen(const PPH21Screen(), 'PPh 21')),
          _drawerItem(Icons.description, 'Slip Gaji', () => _openScreen(const PaySlipScreen(), 'Slip Gaji')),
          if (isAdmin) ...[
            const Divider(),
            const Padding(
              padding: EdgeInsets.only(left: 16, top: 8, bottom: 4),
              child: Text('PENGATURAN', style: TextStyle(fontSize: 11, color: Colors.grey, fontWeight: FontWeight.w600)),
            ),
            _drawerItem(Icons.history, 'Audit Log', () => _openScreen(const AuditLogScreen(), 'Audit Log')),
            _drawerItem(Icons.lock, 'Pengaturan PIN', () => _openScreen(const PinSetupScreen(), 'Pengaturan PIN')),
            _drawerItem(Icons.settings, 'Pengaturan Aplikasi', () => _openScreen(const SettingsScreen(), 'Pengaturan Aplikasi')),
          ],
          const Divider(),
          _drawerItem(Icons.person, 'Profil', () => _openScreen(const ProfileScreen(), 'Profil')),
          _drawerItem(Icons.logout, 'Logout', () => _confirmLogout(context), color: Colors.red),
        ],
      ),
    );
  }

  Widget _drawerItem(IconData icon, String title, VoidCallback onTap, {Color? color}) {
    return ListTile(
      leading: Icon(icon, color: color ?? const Color(0xFF1565C0)),
      title: Text(title, style: TextStyle(color: color)),
      onTap: onTap,
    );
  }

  void _navigateTo(BuildContext context, int index) {
    Navigator.pop(context);
    setState(() => _selectedIndex = index);
  }

  void _confirmLogout(BuildContext context) {
    Navigator.pop(context);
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

