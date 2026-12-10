class PphUtil {
  static double calculatePPhProgressive(double pkp) {
    const layers = [
      (limit: 60000000.0, rate: 0.05),
      (limit: 250000000.0, rate: 0.15),
      (limit: 500000000.0, rate: 0.25),
      (limit: 5000000000.0, rate: 0.30),
      (limit: double.infinity, rate: 0.35),
    ];

    double remainingPkp = pkp;
    double totalPph = 0;

    for (final layer in layers) {
      if (remainingPkp <= 0) break;
      final taxableAmount = remainingPkp < layer.limit
          ? remainingPkp
          : layer.limit;
      totalPph += taxableAmount * layer.rate;
      remainingPkp -= taxableAmount;
    }

    return totalPph;
  }

  static const List<String> ptkpOptions = [
    'TK/0', 'TK/1', 'TK/2', 'TK/3',
    'K/0', 'K/1', 'K/2', 'K/3',
  ];
}
