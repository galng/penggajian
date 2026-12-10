class UserModel {
  final int id;
  final String? name;
  final String? email;
  final String? role;
  final List<String>? permissions;

  UserModel({
    required this.id,
    this.name,
    this.email,
    this.role,
    this.permissions,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: json['id'] ?? 0,
      name: json['name'],
      email: json['email'],
      role: json['role'],
      permissions: json['permissions'] != null
          ? List<String>.from(json['permissions'])
          : null,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'email': email,
    'role': role,
    'permissions': permissions,
  };
}