import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:penggajian/app.dart';
import 'package:penggajian/providers/auth_provider.dart';
import 'package:penggajian/providers/settings_provider.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()),
        ChangeNotifierProvider(create: (_) => SettingsProvider()),
      ],
      child: const App(),
    ),
  );
}
