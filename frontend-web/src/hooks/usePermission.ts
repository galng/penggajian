import { useAuth } from '../contexts/AuthContext';
import { PermissionMap } from '../types';

const PERMISSIONS: Record<string, PermissionMap> = {
  super_administrator: {
    canVerify: true, canApprove: true, canPay: true,
    canManageUsers: true, canManageSettings: true,
    canCrud: true, canDelete: true, canPublish: true,
    canGenerate: true, canExport: true, canPrint: true,
    menus: [
      'dashboard', 'gaji', 'pegawai', 'setting', 'grade-gaji', 'komponen-penghasilan', 'komponen-potongan',
      'insentif', 'slip-gaji', 'pinjaman', 'lainnya', 'bpjs',
      'audit-log', 'lembur', 'produktivitas', 'pph21', 'thr',
    ],
  },
  direktur_utama: {
    canVerify: true, canApprove: true, canPay: true,
    canManageUsers: false, canManageSettings: false,
    canCrud: false, canDelete: false, canPublish: true,
    canGenerate: false, canExport: true, canPrint: true,
    menus: [
      'dashboard', 'gaji', 'pegawai', 'grade-gaji', 'pph21-setting', 'komponen-penghasilan', 'komponen-potongan',
      'insentif', 'slip-gaji', 'pinjaman', 'bpjs',
      'audit-log', 'lembur', 'produktivitas', 'pph21', 'thr',
    ],
  },
  direktur_operasional: {
    canVerify: true, canApprove: true, canPay: true,
    canManageUsers: false, canManageSettings: false,
    canCrud: false, canDelete: false, canPublish: false,
    canGenerate: false, canExport: true, canPrint: true,
    menus: [
      'dashboard', 'gaji', 'pegawai', 'komponen-penghasilan', 'komponen-potongan',
      'slip-gaji', 'pinjaman', 'bpjs', 'lembur', 'produktivitas',
    ],
  },
  direktur_bisnis: {
    canVerify: true, canApprove: true, canPay: true,
    canManageUsers: false, canManageSettings: false,
    canCrud: false, canDelete: false, canPublish: false,
    canGenerate: false, canExport: true, canPrint: true,
    menus: [
      'dashboard', 'gaji', 'pegawai', 'komponen-penghasilan', 'komponen-potongan',
      'slip-gaji', 'insentif', 'produktivitas',
    ],
  },
  komisaris: {
    canVerify: false, canApprove: false, canPay: false,
    canManageUsers: false, canManageSettings: false,
    canCrud: false, canDelete: false, canPublish: false,
    canGenerate: false, canExport: false, canPrint: false,
    menus: ['dashboard'],
  },
  hrd: {
    canVerify: false, canApprove: false, canPay: false,
    canManageUsers: false, canManageSettings: false,
    canCrud: true, canDelete: false, canPublish: false,
    canGenerate: false, canExport: true, canPrint: true,
    menus: ['dashboard', 'pegawai', 'setting', 'grade-gaji', 'komponen-penghasilan', 'komponen-potongan', 'slip-gaji', 'pph21-setting'],
  },
  sdi: {
    canVerify: false, canApprove: false, canPay: false,
    canManageUsers: false, canManageSettings: false,
    canCrud: true, canDelete: false, canPublish: false,
    canGenerate: false, canExport: true, canPrint: true,
    menus: ['dashboard', 'pegawai', 'setting', 'grade-gaji', 'pph21-setting', 'komponen-penghasilan', 'komponen-potongan', 'slip-gaji'],
  },
  accounting: {
    canVerify: false, canApprove: false, canPay: false,
    canManageUsers: false, canManageSettings: false,
    canCrud: true, canDelete: false, canPublish: false,
    canGenerate: true, canExport: true, canPrint: true,
    menus: ['dashboard', 'gaji', 'bpjs', 'pph21', 'thr', 'slip-gaji', 'pinjaman'],
  },
  finance: {
    canVerify: false, canApprove: false, canPay: false,
    canManageUsers: false, canManageSettings: false,
    canCrud: true, canDelete: false, canPublish: false,
    canGenerate: true, canExport: true, canPrint: true,
    menus: ['dashboard', 'gaji', 'bpjs', 'pph21', 'thr', 'slip-gaji', 'pinjaman', 'insentif'],
  },
  kepala_divisi: {
    canVerify: true, canApprove: false, canPay: false,
    canManageUsers: false, canManageSettings: false,
    canCrud: false, canDelete: false, canPublish: false,
    canGenerate: false, canExport: true, canPrint: true,
    menus: ['dashboard', 'pegawai', 'gaji', 'komponen-penghasilan', 'komponen-potongan', 'slip-gaji', 'lembur', 'produktivitas'],
  },
  kepala_cabang: {
    canVerify: true, canApprove: false, canPay: false,
    canManageUsers: false, canManageSettings: false,
    canCrud: false, canDelete: false, canPublish: false,
    canGenerate: false, canExport: true, canPrint: true,
    menus: ['dashboard', 'pegawai', 'gaji', 'komponen-penghasilan', 'komponen-potongan', 'slip-gaji', 'pinjaman'],
  },
  kepala_kantor_kas: {
    canVerify: false, canApprove: false, canPay: false,
    canManageUsers: false, canManageSettings: false,
    canCrud: false, canDelete: false, canPublish: false,
    canGenerate: false, canExport: false, canPrint: true,
    menus: ['dashboard', 'pegawai', 'komponen-penghasilan', 'komponen-potongan', 'slip-gaji'],
  },
  supervisor: {
    canVerify: true, canApprove: false, canPay: false,
    canManageUsers: false, canManageSettings: false,
    canCrud: false, canDelete: false, canPublish: false,
    canGenerate: false, canExport: true, canPrint: true,
    menus: ['dashboard', 'pegawai', 'gaji', 'komponen-penghasilan', 'komponen-potongan', 'slip-gaji', 'lembur'],
  },
  auditor_internal: {
    canVerify: false, canApprove: false, canPay: false,
    canManageUsers: false, canManageSettings: false,
    canCrud: false, canDelete: false, canPublish: false,
    canGenerate: false, canExport: true, canPrint: true,
    menus: ['dashboard', 'gaji', 'pegawai', 'komponen-penghasilan', 'komponen-potongan', 'audit-log', 'slip-gaji', 'bpjs', 'pph21', 'thr'],
  },
  spi: {
    canVerify: false, canApprove: false, canPay: false,
    canManageUsers: false, canManageSettings: false,
    canCrud: false, canDelete: false, canPublish: false,
    canGenerate: false, canExport: true, canPrint: true,
    menus: ['dashboard', 'gaji', 'pegawai', 'komponen-penghasilan', 'komponen-potongan', 'audit-log', 'slip-gaji', 'bpjs', 'pph21', 'thr'],
  },
  it_administrator: {
    canVerify: false, canApprove: false, canPay: false,
    canManageUsers: true, canManageSettings: true,
    canCrud: true, canDelete: true, canPublish: false,
    canGenerate: false, canExport: true, canPrint: true,
    menus: ['dashboard', 'pegawai', 'setting', 'audit-log', 'slip-gaji', 'lainnya', 'komponen-penghasilan', 'komponen-potongan'],
  },
  pegawai: {
    canVerify: false, canApprove: false, canPay: false,
    canManageUsers: false, canManageSettings: false,
    canCrud: false, canDelete: false, canPublish: false,
    canGenerate: false, canExport: true, canPrint: true,
    menus: ['dashboard', 'slip-gaji'],
  },
};

interface UsePermissionReturn extends PermissionMap {
  role: string;
  roleLabel: string;
  hasMenu: (menu: string) => boolean;
  can: (action: string) => boolean;
  isAtLeast: (minRole: string) => boolean;
}

const ROLE_LABELS: Record<string, string> = {
  super_administrator: 'Super Administrator',
  direktur_utama: 'Direktur Utama',
  direktur_operasional: 'Direktur Operasional',
  direktur_bisnis: 'Direktur Bisnis',
  komisaris: 'Komisaris',
  hrd: 'HRD',
  sdi: 'SDI',
  accounting: 'Accounting',
  finance: 'Finance',
  kepala_divisi: 'Kepala Divisi',
  kepala_cabang: 'Kepala Cabang',
  kepala_kantor_kas: 'Kepala Kantor Kas',
  supervisor: 'Supervisor',
  auditor_internal: 'Auditor Internal',
  spi: 'SPI',
  it_administrator: 'IT Administrator',
  pegawai: 'Pegawai',
};

const ROLE_LEVELS = [
  'pegawai', 'kepala_kantor_kas', 'supervisor', 'kepala_cabang',
  'kepala_divisi', 'hrd', 'sdi', 'accounting', 'finance',
  'auditor_internal', 'spi', 'it_administrator',
  'direktur_operasional', 'direktur_bisnis', 'direktur_utama',
  'komisaris', 'super_administrator',
];

export function usePermission(): UsePermissionReturn {
  const { user } = useAuth();
  const role = user?.role || 'pegawai';
  const serverPerms = user?.role_permissions;
  const hardcoded = PERMISSIONS[role] || PERMISSIONS.pegawai;
  const perm = serverPerms
    ? { ...hardcoded, ...serverPerms, menus: [...new Set([...(hardcoded.menus || []), ...(serverPerms.menus || [])])] }
    : hardcoded;

  return {
    role,
    roleLabel: ROLE_LABELS[role] || role,
    ...perm,
    hasMenu: (menu: string) => perm.menus.includes(menu),
    can: (action: string) => !!(perm as unknown as Record<string, boolean>)[action],
    isAtLeast: (minRole: string) => {
      return ROLE_LEVELS.indexOf(role) >= ROLE_LEVELS.indexOf(minRole);
    },
  };
}
