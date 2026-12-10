import 'dart:convert';
import 'dart:typed_data';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:penggajian/providers/settings_provider.dart';
import 'package:provider/provider.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  final _picker = ImagePicker();
  String? _uploadingKey;

  Future<void> _pickImage(String key) async {
    final picked = await _picker.pickImage(source: ImageSource.gallery, maxWidth: 512, maxHeight: 512);
    if (picked == null) return;
    setState(() => _uploadingKey = key);
    try {
      await context.read<SettingsProvider>().uploadImage(key, File(picked.path));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('$key berhasil diupload')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Gagal upload: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _uploadingKey = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Consumer<SettingsProvider>(
      builder: (context, settings, _) {
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            _buildImagePicker(context, 'Favicon', 'favicon', settings.favicon, 48),
            const SizedBox(height: 16),
            _buildImagePicker(context, 'Logo', 'logo', settings.logo, 48),
            const SizedBox(height: 16),
            _buildImagePicker(context, 'Logo Light', 'logo_light', settings.logoLight, 48),
            const SizedBox(height: 24),
            Text(
              'Upload gambar dengan format PNG atau JPG, maksimal 512KB.',
              style: TextStyle(color: Colors.grey[600], fontSize: 13),
            ),
          ],
        );
      },
    );
  }

  Widget _buildImagePicker(BuildContext context, String label, String key, String? currentImage, double previewSize) {
    final isUploading = _uploadingKey == key;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
            const SizedBox(height: 12),
            Row(
              children: [
                if (currentImage != null)
                  Container(
                    width: previewSize,
                    height: previewSize,
                    decoration: BoxDecoration(
                      border: Border.all(color: Colors.grey[300]!),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: _buildPreview(currentImage, previewSize),
                  ),
                if (currentImage != null) const SizedBox(width: 12),
                isUploading
                    ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2))
                    : ElevatedButton.icon(
                        onPressed: () => _pickImage(key),
                        icon: const Icon(Icons.upload, size: 18),
                        label: const Text('Pilih Gambar'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF1E88E5),
                          foregroundColor: Colors.white,
                        ),
                      ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPreview(String dataUrl, double size) {
    try {
      final parts = dataUrl.split(',');
      final bytes = parts.length > 1 ? base64Decode(parts[1]) : base64Decode(dataUrl);
      return Image.memory(bytes, width: size, height: size, fit: BoxFit.contain, errorBuilder: (_, __, ___) => const Icon(Icons.broken_image));
    } catch (_) {
      return const Icon(Icons.broken_image);
    }
  }
}
