import 'package:flutter/material.dart';
import 'package:penggajian/models/user.dart';
import 'package:penggajian/services/auth_service.dart';

class AuthProvider extends ChangeNotifier {
  final AuthService _authService = AuthService();
  UserModel? _user;
  String? _token;
  bool _isLoading = true;

  UserModel? get user => _user;
  String? get token => _token;
  bool get isLoading => _isLoading;
  bool get isAuthenticated => _token != null;

  AuthProvider() {
    _loadAuth();
  }

  Future<void> _loadAuth() async {
    _isLoading = true;
    _token = await _authService.getToken();
    _user = await _authService.getUser();
    _isLoading = false;
    notifyListeners();
  }

  Future<void> login(String email, String password) async {
    final result = await _authService.login(email, password);
    _token = result['token'] as String?;
    _user = result['user'] as UserModel?;
    notifyListeners();
  }

  Future<void> logout() async {
    await _authService.logout();
    _token = null;
    _user = null;
    notifyListeners();
  }
}
