import 'package:flutter/material.dart';

class ResponsiveLayout {
  static bool isTablet(BuildContext context) {
    return MediaQuery.of(context).size.shortestSide >= 600;
  }

  static bool isPhone(BuildContext context) {
    return MediaQuery.of(context).size.shortestSide < 600;
  }

  static double getMaxContentWidth(BuildContext context) {
    if (isTablet(context)) {
      return 720;
    }
    return double.infinity;
  }

  static EdgeInsets getPadding(BuildContext context) {
    if (isTablet(context)) {
      return const EdgeInsets.symmetric(horizontal: 24, vertical: 16);
    }
    return const EdgeInsets.symmetric(horizontal: 12, vertical: 8);
  }

  static int getCrossAxisCount(BuildContext context) {
    if (MediaQuery.of(context).size.width >= 900) return 3;
    if (isTablet(context)) return 2;
    return 1;
  }
}
