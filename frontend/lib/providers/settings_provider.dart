import 'dart:convert';
import 'dart:io';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:penggajian/services/api_service.dart';

class SettingsProvider extends ChangeNotifier {
  final ApiService _api = ApiService();
  String? _logo;
  String? _logoLight;
  String? _favicon;
  bool _isLoading = false;

  String? get logo => _logo;
  String? get logoLight => _logoLight;
  String? get favicon => _favicon;
  bool get isLoading => _isLoading;

  Future<void> load() async {
    _isLoading = true;
    notifyListeners();
    try {
      final res = await _api.get('/settings');
      final data = res.data['data'] as Map<String, dynamic>? ?? {};
      _logo = data['logo'] as String?;
      _logoLight = data['logo_light'] as String?;
      _favicon = data['favicon'] as String?;
    } catch (_) {}
    _isLoading = false;
    notifyListeners();
  }

  Future<void> uploadImage(String key, File file) async {
    try {
      final formData = FormData.fromMap({
        'key': key,
        'file': await MultipartFile.fromFile(file.path, filename: file.path.split('/').last),
      });
      await _api.post('/settings/upload', data: formData);
      final bytes = await file.readAsBytes();
      final mimeType = file.path.endsWith('.png') ? 'image/png' : 'image/jpeg';
      final base64Data = 'data:$mimeType;base64,${base64Encode(bytes)}';
      if (key == 'logo') _logo = base64Data;
      if (key == 'logo_light') _logoLight = base64Data;
      if (key == 'favicon') _favicon = base64Data;
      notifyListeners();
    } catch (_) {
      rethrow;
    }
  }
}
