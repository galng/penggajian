export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  last_login_at?: string;
  last_login_ip?: string;
  security_pin?: string;
  pin_set_at?: string;
  role_permissions?: PermissionMap | null;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface DashboardData {
  total_employees: number;
  employees_active: number;
  employees_inactive: number;
  total_payroll_processed: number;
  paid_count: number;
  total_take_home_pay: number;
  total_pendapatan: number;
  total_potongan: number;
  total_gaji_pokok: number;
  periode: string;
  recent_payrolls?: PayrollSummary[];
  status_count?: Record<string, number>;
}

export interface PayrollSummary {
  id: number;
  nama: string;
  nik: string;
  gaji_bersih: number;
  status: string;
}

export interface PermissionMap {
  canVerify: boolean;
  canApprove: boolean;
  canPay: boolean;
  canManageUsers: boolean;
  canManageSettings: boolean;
  canCrud: boolean;
  canDelete: boolean;
  canPublish: boolean;
  canGenerate: boolean;
  canExport: boolean;
  canPrint: boolean;
  menus: string[];
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export interface Position {
  id: number;
  nama: string;
  gaji_pokok: number;
  tunj_fungsional: number;
  tunj_komunikasi: number;
  tunj_struktural: number;
  tunj_jobdesc: number;
  tunj_kendaraan: number;
  tunj_pendidikan: number;
  tunj_masakerja: number;
  tunj_insentif: number;
  tunj_makan: number;
  tunj_pph: number;
  tunj_jamsostek: number;
  pot_angsuran: number;
  pot_pph: number;
  pot_bpjs: number;
  bpjs_pegawai: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ApprovalStatusProps {
  model: string;
  id: number;
  verifiedBy?: number | null;
  verifiedAt?: string | null;
  approvedBy?: number | null;
  approvedAt?: string | null;
  status?: string;
  onUpdate?: (data: unknown) => void;
}
