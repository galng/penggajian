class AuditLogModel {
  final int id;
  final int? userId;
  final String? userName;
  final String? action;
  final String? deskripsi;
  final String? modelType;
  final int? modelId;
  final Map<String, dynamic>? oldValues;
  final Map<String, dynamic>? newValues;
  final String? ipAddress;
  final String? userAgent;
  final String? hash;
  final String? previousHash;
  final String? createdAt;

  AuditLogModel({
    required this.id,
    this.userId,
    this.userName,
    this.action,
    this.deskripsi,
    this.modelType,
    this.modelId,
    this.oldValues,
    this.newValues,
    this.ipAddress,
    this.userAgent,
    this.hash,
    this.previousHash,
    this.createdAt,
  });

  factory AuditLogModel.fromJson(Map<String, dynamic> json) {
    return AuditLogModel(
      id: json['id'] ?? 0,
      userId: json['user_id'],
      userName: json['user_name'] ?? json['user']?['name'],
      action: json['action'],
      deskripsi: json['description'],
      modelType: json['model_type'],
      modelId: json['model_id'],
      oldValues: json['old_values'],
      newValues: json['new_values'],
      ipAddress: json['ip_address'],
      userAgent: json['user_agent'],
      hash: json['hash'],
      previousHash: json['previous_hash'],
      createdAt: json['created_at'],
    );
  }
}