import 'package:flutter/material.dart';
import 'package:penggajian/services/api_service.dart';

class PinSetupScreen extends StatefulWidget {
  const PinSetupScreen({super.key});

  @override
  State<PinSetupScreen> createState() => _PinSetupScreenState();
}

class _PinSetupScreenState extends State<PinSetupScreen> {
  final _pinController = TextEditingController();
  final _confirmController = TextEditingController();
  final _oldPinController = TextEditingController();
  final _formKey = GlobalKey<FormState>();
  final ApiService _api = ApiService();
  bool _isLoading = false;
  bool _hasPin = false;
  bool _obscureOld = true;
  bool _obscureNew = true;
  bool _obscureConfirm = true;

  @override
  void initState() {
    super.initState();
    _checkPin();
  }

  @override
  void dispose() {
    _pinController.dispose();
    _confirmController.dispose();
    _oldPinController.dispose();
    super.dispose();
  }

  Future<void> _checkPin() async {
    try {
      final res = await _api.get('/pin/status');
      final hp = res.data['data']?['has_pin'] ?? res.data['has_pin'];
      _hasPin = hp == true || hp == 1;
    } catch (_) {}
    if (mounted) setState(() {});
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() { _isLoading = true; });
    try {
      final body = {
        'pin': _pinController.text,
        'pin_confirmation': _confirmController.text,
      };
      if (_hasPin) body['old_pin'] = _oldPinController.text;
      final endpoint = _hasPin ? '/pin/change' : '/pin/setup';
      await _api.post(endpoint, data: body);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('PIN berhasil disimpan')),
        );
        Navigator.pop(context);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(ApiService.extractErrorMessage(e))),
        );
      }
    }
    if (mounted) setState(() { _isLoading = false; });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(_hasPin ? 'Ubah PIN' : 'Buat PIN')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Icon(Icons.lock_outline, size: 64, color: const Color(0xFF1565C0)),
              const SizedBox(height: 16),
              Text(
                _hasPin ? 'Masukkan PIN lama dan PIN baru Anda' : 'Buat PIN keamanan untuk verifikasi transaksi',
                textAlign: TextAlign.center,
                style: const TextStyle(color: Colors.grey),
              ),
              const SizedBox(height: 32),
              if (_hasPin) _buildPinField('PIN Lama', _oldPinController, _obscureOld, () {
                setState(() { _obscureOld = !_obscureOld; });
              }),
              if (_hasPin) const SizedBox(height: 16),
              _buildPinField('PIN Baru', _pinController, _obscureNew, () {
                setState(() { _obscureNew = !_obscureNew; });
              }),
              const SizedBox(height: 16),
              _buildPinField('Konfirmasi PIN Baru', _confirmController, _obscureConfirm, () {
                setState(() { _obscureConfirm = !_obscureConfirm; });
              }, isConfirm: true),
              const SizedBox(height: 32),
              ElevatedButton(
                onPressed: _isLoading ? null : _save,
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF1565C0),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                child: _isLoading
                    ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : Text(_hasPin ? 'Ubah PIN' : 'Simpan PIN', style: const TextStyle(fontSize: 16)),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildPinField(String label, TextEditingController controller, bool obscure, VoidCallback toggle, {bool isConfirm = false}) {
    return TextFormField(
      controller: controller,
      obscureText: obscure,
      maxLength: 6,
      keyboardType: TextInputType.number,
      decoration: InputDecoration(
        labelText: label,
        counterText: '',
        suffixIcon: IconButton(icon: Icon(obscure ? Icons.visibility_off : Icons.visibility), onPressed: toggle),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
      ),
      validator: (v) {
        if (v == null || v.isEmpty) return '$label harus diisi';
        if (v.length < 4) return 'PIN minimal 4 digit';
        if (isConfirm && v != _pinController.text) return 'PIN tidak cocok';
        return null;
      },
    );
  }
}
