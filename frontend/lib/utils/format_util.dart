import 'package:intl/intl.dart';

class FormatUtil {
  static final _currencyFormat = NumberFormat.currency(
    locale: 'id_ID',
    symbol: 'Rp ',
    decimalDigits: 0,
  );

  static final _dateFormat = DateFormat('dd MMMM yyyy', 'id_ID');

  static String formatRupiah(num? number) {
    if (number == null || number.isNaN) return 'Rp 0';
    return _currencyFormat.format(number);
  }

  static String formatDate(String? date) {
    if (date == null || date.isEmpty) return '';
    try {
      final d = DateTime.parse(date);
      return _dateFormat.format(d);
    } catch (_) {
      return date;
    }
  }

  static String getPeriodeLabel(String? periode) {
    if (periode == null || periode.isEmpty) return '';
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
    ];
    final parts = periode.split('-');
    if (parts.length == 2) {
      final monthIndex = int.tryParse(parts[1]) ?? 1;
      if (monthIndex >= 1 && monthIndex <= 12) {
        return '${months[monthIndex - 1]} ${parts[0]}';
      }
    }
    return periode;
  }

  static List<Map<String, String>> getMonthOptions() {
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
    ];
    return List.generate(12, (i) {
      return {
        'label': months[i],
        'value': (i + 1).toString().padLeft(2, '0'),
      };
    });
  }

  static List<String> getYearOptions() {
    final currentYear = DateTime.now().year;
    return List.generate(5, (i) => (currentYear - 2 + i).toString());
  }

  static String getStatusLabel(String status) {
    const labels = {
      'hadir': 'Hadir',
      'sakit': 'Sakit',
      'cuti': 'Cuti',
      'ijin': 'Izin',
      'dinas': 'Dinas',
      'alpha': 'Alpha',
      'terlambat': 'Terlambat',
    };
    return labels[status] ?? status;
  }
}
