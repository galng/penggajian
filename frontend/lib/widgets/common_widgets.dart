import 'package:flutter/material.dart';
import 'package:penggajian/utils/format_util.dart';

class RupiahText extends StatelessWidget {
  final num? value;
  final TextStyle? style;
  final TextAlign? textAlign;

  const RupiahText(this.value, {super.key, this.style, this.textAlign});

  @override
  Widget build(BuildContext context) {
    return Text(
      FormatUtil.formatRupiah(value),
      style: style,
      textAlign: textAlign,
    );
  }
}

class StatusBadge extends StatelessWidget {
  final String status;
  final double fontSize;

  static const Map<String, Color> _statusColors = {
    'hadir': Color(0xFF4CAF50),
    'sakit': Color(0xFFFF9800),
    'cuti': Color(0xFF2196F3),
    'ijin': Color(0xFF9C27B0),
    'dinas': Color(0xFF00BCD4),
    'alpha': Color(0xFFF44336),
    'terlambat': Color(0xFFFF5722),
    'draft': Color(0xFF9E9E9E),
    'verified': Color(0xFF4CAF50),
    'approved': Color(0xFF1565C0),
    'paid': Color(0xFF2E7D32),
    'rejected': Color(0xFFF44336),
    'aktif': Color(0xFF4CAF50),
    'lunas': Color(0xFF1565C0),
  };

  const StatusBadge(this.status, {super.key, this.fontSize = 11});

  @override
  Widget build(BuildContext context) {
    final color = _statusColors[status] ?? Colors.grey;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Text(
        FormatUtil.getStatusLabel(status),
        style: TextStyle(
          color: Colors.white,
          fontSize: fontSize,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}

class LoadingOverlay extends StatelessWidget {
  final String message;

  const LoadingOverlay({super.key, this.message = 'Memuat data...'});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const CircularProgressIndicator(color: Color(0xFF1E88E5)),
          const SizedBox(height: 12),
          Text(message, style: const TextStyle(color: Colors.grey, fontSize: 14)),
        ],
      ),
    );
  }
}

class EmptyState extends StatelessWidget {
  final String title;
  final String subtitle;

  const EmptyState({
    super.key,
    this.title = 'Tidak ada data',
    this.subtitle = '',
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.inbox_outlined, size: 64, color: Colors.grey[300]),
          const SizedBox(height: 12),
          Text(title, style: const TextStyle(fontSize: 16, color: Colors.grey)),
          if (subtitle.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(subtitle, style: const TextStyle(fontSize: 13, color: Colors.grey)),
          ],
        ],
      ),
    );
  }
}

class ErrorView extends StatelessWidget {
  final String message;
  final VoidCallback? onRetry;

  const ErrorView(this.message, {super.key, this.onRetry});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, size: 48, color: Colors.red),
            const SizedBox(height: 12),
            Text(message, textAlign: TextAlign.center, style: const TextStyle(color: Colors.red)),
            if (onRetry != null) ...[
              const SizedBox(height: 16),
              ElevatedButton.icon(
                onPressed: onRetry,
                icon: const Icon(Icons.refresh),
                label: const Text('Coba Lagi'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class PeriodPicker extends StatelessWidget {
  final String month;
  final String year;
  final VoidCallback onMonthTap;
  final VoidCallback onYearTap;

  const PeriodPicker({
    super.key,
    required this.month,
    required this.year,
    required this.onMonthTap,
    required this.onYearTap,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      child: Row(
        children: [
          _FilterButton(label: FormatUtil.getMonthOptions()
              .firstWhere((m) => m['value'] == month)['label']!,
            onTap: onMonthTap),
          const SizedBox(width: 8),
          _FilterButton(label: year, onTap: onYearTap),
        ],
      ),
    );
  }
}

class _FilterButton extends StatelessWidget {
  final String label;
  final VoidCallback onTap;

  const _FilterButton({required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: const Color(0xFFE3F2FD),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Text(label, style: const TextStyle(
          fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF1E88E5))),
      ),
    );
  }
}

class ApprovalBadge extends StatelessWidget {
  final String status;
  final double fontSize;

  const ApprovalBadge(this.status, {super.key, this.fontSize = 11});

  @override
  Widget build(BuildContext context) {
    IconData icon;
    Color color;
    switch (status) {
      case 'draft':
        icon = Icons.edit_note;
        color = Colors.grey;
      case 'verified':
        icon = Icons.verified;
        color = const Color(0xFF4CAF50);
      case 'approved':
        icon = Icons.thumb_up;
        color = const Color(0xFF1565C0);
      case 'paid':
        icon = Icons.paid;
        color = const Color(0xFF2E7D32);
      case 'rejected':
        icon = Icons.cancel;
        color = const Color(0xFFF44336);
      default:
        icon = Icons.help_outline;
        color = Colors.grey;
    }
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withAlpha(25),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withAlpha(100)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: color),
          const SizedBox(width: 4),
          Text(
            status.toUpperCase(),
            style: TextStyle(
              color: color,
              fontSize: fontSize,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}
