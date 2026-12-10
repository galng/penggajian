import React, { useState, useEffect, useCallback } from 'react';
import { usePermission } from '../hooks/usePermission';
import api from '../services/api';
import { useToast } from '../components/Toast';
import ConfirmDialog from '../components/ConfirmDialog';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

interface PositionOption {
  id: number;
  nama: string;
}

interface EmployeeItem {
  id: number;
  position_id?: number | null;
  position?: PositionOption | string | null;
  job_position?: PositionOption | null;
  user?: { id: number; name?: string; email?: string };
  atasan_langsung?: { id: number; user?: { name?: string }; nik?: string } | null;
  nik?: string; nip?: string;
  gender?: string; place_of_birth?: string; date_of_birth?: string;
  address?: string; kecamatan?: string; kabupaten?: string; provinsi?: string; kode_pos?: string;
  phone?: string; foto?: string;
  religion?: string; golongan_darah?: string;
  marital_status?: string; jumlah_anak?: number; nama_pasangan?: string;
  pendidikan?: string; jurusan?: string; universitas?: string;
  grade?: string; employment_status?: string; status_pegawai?: string; status_kerja?: string;
  department?: string; lokasi_kerja?: string; cabang?: string;
  atasan_langsung_id?: number | null; direktur_pembina?: string; unit_kerja?: string;
  shift_kerja?: string; hari_kerja?: string; kalender_nasional?: string; kalender_internal?: string;
  tanggal_pkwt?: string; tanggal_tetap?: string; tanggal_keluar?: string; tanggal_pensiun?: string;
  alasan_resign?: string;
  join_date?: string; masa_percobaan?: number; masa_kontrak?: number;
  training_mulai?: string; training_selesai?: string; perpanjangan_training?: number;
  pkwt_mulai?: string; pkwt_selesai?: string; perpanjangan_pkwt?: number;
  evaluasi?: string;
  bank_name?: string; bank_account?: string;
  bpjs_kesehatan?: string; bpjs_ketenagakerjaan?: string; npwp?: string;
  ptkp_status?: string; is_active?: boolean; potong_zakat?: boolean;
  saldo_limit_qardhul?: number;
  grade_info?: {
    grade_code: string; tier_name: string; tahun_kerja: number;
    min_gaji: number; max_gaji: number; gaji_pokok: number;
    allowances: Record<string, number>;
  } | null;
}

interface EmployeeForm {
  email: string; password: string; name: string;
  nik: string; nip: string;
  position_id: number | string;
  gender: string; place_of_birth: string; date_of_birth: string;
  address: string; kecamatan: string; kabupaten: string; provinsi: string; kode_pos: string;
  phone: string; foto: string;
  religion: string; golongan_darah: string;
  marital_status: string; jumlah_anak: number | string; nama_pasangan: string;
  pendidikan: string; jurusan: string; universitas: string;
  grade: string; employment_status: string; status_pegawai: string; status_kerja: string;
  position: string; department: string;
  lokasi_kerja: string; cabang: string;
  atasan_langsung_id: number | string; direktur_pembina: string; unit_kerja: string;
  shift_kerja: string; hari_kerja: string; kalender_nasional: string; kalender_internal: string;
  tanggal_pkwt: string; tanggal_tetap: string; tanggal_keluar: string; tanggal_pensiun: string;
  alasan_resign: string;
  join_date: string; masa_percobaan: number | string; masa_kontrak: number | string;
  training_mulai: string; training_selesai: string; perpanjangan_training: number | string;
  pkwt_mulai: string; pkwt_selesai: string; perpanjangan_pkwt: number | string;
  evaluasi: string;
  bank_name: string; bank_account: string;
  bpjs_kesehatan: string; bpjs_ketenagakerjaan: string; npwp: string;
  ptkp_status: string; is_active: boolean; potong_zakat: boolean;
  saldo_limit_qardhul: number | string;
}

const initForm = (item: EmployeeItem | null): EmployeeForm => ({
  email: item?.user?.email || '', password: '', name: item?.user?.name || '',
  nik: item?.nik || '', nip: item?.nip || '',
  position_id: item?.position_id ?? '',
  gender: item?.gender || '', place_of_birth: item?.place_of_birth || '', date_of_birth: item?.date_of_birth || '',
  address: item?.address || '', kecamatan: item?.kecamatan || '', kabupaten: item?.kabupaten || '', provinsi: item?.provinsi || '', kode_pos: item?.kode_pos || '',
  phone: item?.phone || '', foto: item?.foto || '',
  religion: item?.religion || '', golongan_darah: item?.golongan_darah || '',
  marital_status: item?.marital_status || '', jumlah_anak: item?.jumlah_anak ?? '', nama_pasangan: item?.nama_pasangan || '',
  pendidikan: item?.pendidikan || '', jurusan: item?.jurusan || '', universitas: item?.universitas || '',
  grade: item?.grade || '', employment_status: item?.employment_status || '', status_pegawai: item?.status_pegawai || '', status_kerja: item?.status_kerja || '',
  position: item?.job_position?.nama || (typeof item?.position === 'object' ? (item.position as PositionOption)?.nama || '' : (item?.position || '')),
  department: item?.department || '',
  lokasi_kerja: item?.lokasi_kerja || '', cabang: item?.cabang || '',
  atasan_langsung_id: item?.atasan_langsung_id ?? '', direktur_pembina: item?.direktur_pembina || '', unit_kerja: item?.unit_kerja || '',
  shift_kerja: item?.shift_kerja || '', hari_kerja: item?.hari_kerja || '',
  kalender_nasional: item?.kalender_nasional || '', kalender_internal: item?.kalender_internal || '',
  tanggal_pkwt: item?.tanggal_pkwt || '', tanggal_tetap: item?.tanggal_tetap || '',
  tanggal_keluar: item?.tanggal_keluar || '', tanggal_pensiun: item?.tanggal_pensiun || '',
  alasan_resign: item?.alasan_resign || '',
  join_date: item?.join_date || '', masa_percobaan: item?.masa_percobaan ?? '', masa_kontrak: item?.masa_kontrak ?? '',
  training_mulai: item?.training_mulai || '', training_selesai: item?.training_selesai || '',
  perpanjangan_training: item?.perpanjangan_training ?? '',
  pkwt_mulai: item?.pkwt_mulai || '', pkwt_selesai: item?.pkwt_selesai || '',
  perpanjangan_pkwt: item?.perpanjangan_pkwt ?? '',
  evaluasi: item?.evaluasi || '',
  bank_name: item?.bank_name || '', bank_account: item?.bank_account || '',
  bpjs_kesehatan: item?.bpjs_kesehatan || '', bpjs_ketenagakerjaan: item?.bpjs_ketenagakerjaan || '',
  npwp: item?.npwp || '', ptkp_status: item?.ptkp_status || '',
  is_active: item?.is_active ?? true, potong_zakat: item?.potong_zakat ?? false,
  saldo_limit_qardhul: item?.saldo_limit_qardhul ?? '',
});

function getMasaKerja(item: EmployeeItem | null) {
  if (item?.pkwt_mulai) {
    const start = new Date(item.pkwt_mulai);
    const end = item.tanggal_keluar ? new Date(item.tanggal_keluar) : new Date();
    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    if (months < 0) { years--; months += 12; }
    return `${years} Tahun ${months} Bulan`;
  }
  return '-';
}

function fmt(v: unknown) { return (v ?? '') === '' ? '-' : String(v); }

const gradeColor = (code?: string) => {
  if (!code) return '#94a3b8';
  const c = code.charAt(0).toUpperCase();
  if (c === 'A') return '#1E88E5';
  if (c === 'B') return '#43A047';
  if (c === 'C') return '#FB8C00';
  if (c === 'D') return '#E53935';
  return '#94a3b8';
};

function BenefitBadges({ gradeCode }: { gradeCode: string }) {
  const [benefits, setBenefits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.get('/benefit-pegawai').then(res => {
      if (cancelled) return;
      const all: any[] = res.data.data || [];
      const filtered = all.filter((b: any) => {
        if (b.is_active === false) return false;
        if (!b.grade_range) return false;
        return b.grade_range.split(/[,;\s]+/).some((r: string) => {
          const trimmed = r.trim().toLowerCase();
          if (!trimmed) return false;
          if (trimmed.includes('-')) {
            const parts = trimmed.split('-');
            if (parts.length === 2) return gradeCode.toLowerCase() >= parts[0].trim() && gradeCode.toLowerCase() <= parts[1].trim();
          }
          return gradeCode.toLowerCase().includes(trimmed) || trimmed.includes(gradeCode.toLowerCase());
        });
      });
      setBenefits(filtered);
    }).catch(() => setBenefits([])).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [gradeCode]);

  if (loading) return <div style={{padding:'8px 0',fontSize:12,color:'#94a3b8'}}>Memuat benefit...</div>;
  if (benefits.length === 0) return <div style={{padding:'8px 0',fontSize:12,color:'#cbd5e1'}}>Tidak ada benefit untuk grade ini</div>;

  return (
    <div style={{display:'flex',flexWrap:'wrap',gap:6,marginTop:4}}>
      {benefits.map((b: any) => (
        <div key={b.id} style={{
          display:'flex',alignItems:'center',gap:6,padding:'5px 10px',background:'#f8fafc',borderRadius:8,border:'1px solid #e2e8f0',fontSize:12
        }}>
          <span style={{fontWeight:600,color:'#1e293b'}}>{b.benefit_name}</span>
          {b.nominal_value ? <span style={{fontSize:10,background:'#f0fdf4',color:'#2E7D32',padding:'1px 6px',borderRadius:4}}>Rp{Number(b.nominal_value).toLocaleString('id-ID')}</span> : null}
          {b.benefit_type ? <span style={{fontSize:10,color:'#94a3b8'}}>{b.benefit_type}</span> : null}
        </div>
      ))}
    </div>
  );
}

export default function EmployeePage() {
  const { can } = usePermission();
  const { showToast } = useToast();
  const [data, setData] = useState<EmployeeItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [filtered, setFiltered] = useState<EmployeeItem[]>([]);
  const [page, setPage] = useState<number>(1);
  const [lastPage, setLastPage] = useState<number>(1);

  const [activeTab, setActiveTab] = useState<string>('identitas');

  const [showModal, setShowModal] = useState<boolean>(false);
  const [editing, setEditing] = useState<EmployeeItem | null>(null);
  const [form, setForm] = useState<EmployeeForm>({} as EmployeeForm);
  const [saving, setSaving] = useState<boolean>(false);
  const [uploadingFoto, setUploadingFoto] = useState<boolean>(false);
  const [positions, setPositions] = useState<PositionOption[]>([]);
  const [employeeList, setEmployeeList] = useState<EmployeeItem[]>([]);

  const [detail, setDetail] = useState<EmployeeItem | null>(null);
  const [detailTab, setDetailTab] = useState<string>('personal');

  const [confirmDelete, setConfirmDelete] = useState<EmployeeItem | null>(null);

  const [riwayatType, setRiwayatType] = useState<string>('jabatan');
  const [riwayatData, setRiwayatData] = useState<Record<string, any[]>>({});
  const [riwayatLoading, setRiwayatLoading] = useState<Record<string, boolean>>({});
  const [showRiwayatModal, setShowRiwayatModal] = useState<boolean>(false);
  const [editingRiwayat, setEditingRiwayat] = useState<any>(null);
  const [riwayatForm, setRiwayatForm] = useState<Record<string, any>>({});

  const RIWAYAT_TYPES: {key: string; label: string}[] = [
    {key:'jabatan', label:'Jabatan'}, {key:'grade', label:'Grade'}, {key:'gaji', label:'Gaji'},
    {key:'pendidikan', label:'Pendidikan'}, {key:'pelatihan', label:'Pelatihan'}, {key:'sertifikasi', label:'Sertifikasi'},
    {key:'organisasi', label:'Organisasi'}, {key:'penghargaan', label:'Penghargaan'}, {key:'prestasi', label:'Prestasi'},
    {key:'promosi', label:'Promosi'}, {key:'mutasi', label:'Mutasi'}, {key:'sp', label:'SP'},
    {key:'kontrak', label:'Kontrak'}, {key:'mcu', label:'MCU'},
  ];

  const riwayatLabel = (k: string) => RIWAYAT_TYPES.find(r => r.key === k)?.label || k;
  const SALARY_RIWAYAT_TYPES = ['gaji', 'grade', 'jabatan'];
  const isSalaryRelated = (type: string) => SALARY_RIWAYAT_TYPES.includes(type);

  const fetchRiwayat = useCallback(async (empId: number, type: string) => {
    setRiwayatLoading(prev => ({...prev, [type]: true}));
    try {
      const res = await api.get(`/employees/${empId}/riwayat/${type}`);
      setRiwayatData(prev => ({...prev, [type]: res.data.data || []}));
    } catch { setRiwayatData(prev => ({...prev, [type]: []})); }
    finally { setRiwayatLoading(prev => ({...prev, [type]: false})); }
  }, []);

  const handleRiwayatChange = (key: string, value: any) => setRiwayatForm({...riwayatForm, [key]: value});

  const openAddRiwayat = () => { setEditingRiwayat(null); setRiwayatForm({}); setShowRiwayatModal(true); };
  const openEditRiwayat = (item: any) => { setEditingRiwayat(item); setRiwayatForm({...item}); setShowRiwayatModal(true); };

  const handleRiwayatSave = async () => {
    if (!detail) return;
    setSaving(true);
    try {
      const payload: Record<string, any> = {};
      Object.entries(riwayatForm).forEach(([k, v]) => { if (k !== 'id' && k !== 'created_at' && k !== 'updated_at' && k !== 'employee_id') payload[k] = v; });
      if (editingRiwayat) {
        await api.put(`/employees/${detail.id}/riwayat/${riwayatType}/${editingRiwayat.id}`, payload);
        showToast('Riwayat diperbarui', 'success');
      } else {
        await api.post(`/employees/${detail.id}/riwayat/${riwayatType}`, payload);
        showToast('Riwayat ditambahkan', 'success');
      }
      setShowRiwayatModal(false);
      fetchRiwayat(detail.id, riwayatType);
    } catch (err: unknown) {
      showToast((err as any)?.response?.data?.message || 'Gagal menyimpan riwayat', 'error');
    } finally { setSaving(false); }
  };

  const handleRiwayatDelete = async (item: any) => {
    if (!detail) return;
    try {
      await api.delete(`/employees/${detail.id}/riwayat/${riwayatType}/${item.id}`);
      showToast('Riwayat dihapus', 'success');
      fetchRiwayat(detail.id, riwayatType);
    } catch { showToast('Gagal menghapus', 'error'); }
  };

  useEffect(() => {
    if (detail && detailTab === 'riwayat') {
      fetchRiwayat(detail.id, riwayatType);
    }
  }, [detail, detailTab, riwayatType, fetchRiwayat]);

  type RiwayatField = {key: string; label: string; type: string; list?: boolean; required?: boolean; options?: string[]; render?: (v: any) => string};
  const RIWAYAT_FIELDS: Record<string, RiwayatField[]> = {
    jabatan: [
      {key:'position_id',label:'ID Jabatan',type:'number',list:false},
      {key:'nama_jabatan',label:'Nama Jabatan',type:'text',list:true},
      {key:'department',label:'Departemen',type:'text',list:true},
      {key:'tanggal_mulai',label:'Tgl Mulai',type:'date',list:true},
      {key:'tanggal_selesai',label:'Tgl Selesai',type:'date',list:true},
      {key:'sk_number',label:'No SK',type:'text',list:true},
      {key:'notes',label:'Catatan',type:'textarea',list:false},
    ],
    grade: [
      {key:'grade_code',label:'Kode Grade',type:'text',list:true,required:true},
      {key:'grade_name',label:'Nama Grade',type:'text',list:true},
      {key:'tanggal_mulai',label:'Tgl Mulai',type:'date',list:true},
      {key:'tanggal_selesai',label:'Tgl Selesai',type:'date',list:true},
      {key:'notes',label:'Catatan',type:'textarea',list:false},
    ],
    gaji: [
      {key:'gaji_pokok',label:'Gaji Pokok',type:'number',list:true,render:v=>v?`Rp ${Number(v).toLocaleString('id-ID')}`:'-'},
      {key:'tunjangan_jabatan',label:'Tunj Jabatan',type:'number',list:false,render:v=>v?`Rp ${Number(v).toLocaleString('id-ID')}`:'-'},
      {key:'tunjangan_tetap',label:'Tunj Tetap',type:'number',list:false,render:v=>v?`Rp ${Number(v).toLocaleString('id-ID')}`:'-'},
      {key:'tunj_fungsional',label:'Tunj Fungsional',type:'number',list:false,render:v=>v?`Rp ${Number(v).toLocaleString('id-ID')}`:'-'},
      {key:'tunj_struktural',label:'Tunj Struktural',type:'number',list:false,render:v=>v?`Rp ${Number(v).toLocaleString('id-ID')}`:'-'},
      {key:'tunj_komunikasi',label:'Tunj Komunikasi',type:'number',list:false,render:v=>v?`Rp ${Number(v).toLocaleString('id-ID')}`:'-'},
      {key:'tunj_jobdesc',label:'Tunj Jobdesc',type:'number',list:false,render:v=>v?`Rp ${Number(v).toLocaleString('id-ID')}`:'-'},
      {key:'tunj_kendaraan',label:'Tunj Kendaraan',type:'number',list:false,render:v=>v?`Rp ${Number(v).toLocaleString('id-ID')}`:'-'},
      {key:'tunj_pendidikan',label:'Tunj Pendidikan',type:'number',list:false,render:v=>v?`Rp ${Number(v).toLocaleString('id-ID')}`:'-'},
      {key:'tunj_masakerja',label:'Tunj Masa Kerja',type:'number',list:false,render:v=>v?`Rp ${Number(v).toLocaleString('id-ID')}`:'-'},
      {key:'tunj_insentif',label:'Tunj Insentif',type:'number',list:false,render:v=>v?`Rp ${Number(v).toLocaleString('id-ID')}`:'-'},
      {key:'tunj_makan',label:'Tunj Makan',type:'number',list:false,render:v=>v?`Rp ${Number(v).toLocaleString('id-ID')}`:'-'},
      {key:'tanggal_mulai',label:'Tgl Mulai',type:'date',list:true},
      {key:'tanggal_selesai',label:'Tgl Selesai',type:'date',list:true},
      {key:'sk_number',label:'No SK',type:'text',list:true},
      {key:'notes',label:'Catatan',type:'textarea',list:false},
    ],
    pendidikan: [
      {key:'tingkat',label:'Tingkat',type:'select',list:true,options:['SD','SMP','SMA/SMK','D1','D2','D3','S1','S2','S3']},
      {key:'institusi',label:'Institusi',type:'text',list:true},
      {key:'jurusan',label:'Jurusan',type:'text',list:true},
      {key:'tahun_masuk',label:'Tahun Masuk',type:'number',list:true},
      {key:'tahun_lulus',label:'Tahun Lulus',type:'number',list:true},
      {key:'ipk',label:'IPK/Nilai',type:'text',list:true},
      {key:'ijazah_file',label:'File Ijazah',type:'text',list:false},
      {key:'notes',label:'Catatan',type:'textarea',list:false},
    ],
    pelatihan: [
      {key:'nama_pelatihan',label:'Nama Pelatihan',type:'text',list:true,required:true},
      {key:'penyelenggara',label:'Penyelenggara',type:'text',list:true},
      {key:'tanggal_mulai',label:'Tgl Mulai',type:'date',list:true},
      {key:'tanggal_selesai',label:'Tgl Selesai',type:'date',list:true},
      {key:'durasi',label:'Durasi',type:'text',list:true},
      {key:'sertifikat_file',label:'File Sertifikat',type:'text',list:false},
      {key:'deskripsi',label:'Deskripsi',type:'textarea',list:false},
    ],
    sertifikasi: [
      {key:'nama_sertifikasi',label:'Nama Sertifikasi',type:'text',list:true,required:true},
      {key:'penerbit',label:'Penerbit',type:'text',list:true},
      {key:'nomor_sertifikat',label:'No Sertifikat',type:'text',list:true},
      {key:'tanggal_terbit',label:'Tgl Terbit',type:'date',list:true},
      {key:'tanggal_kedaluwarsa',label:'Tgl Kedaluwarsa',type:'date',list:true},
      {key:'file',label:'File',type:'text',list:false},
      {key:'notes',label:'Catatan',type:'textarea',list:false},
    ],
    organisasi: [
      {key:'nama_organisasi',label:'Nama Organisasi',type:'text',list:true,required:true},
      {key:'jabatan',label:'Jabatan',type:'text',list:true},
      {key:'tahun_mulai',label:'Tahun Mulai',type:'number',list:true},
      {key:'tahun_selesai',label:'Tahun Selesai',type:'number',list:true},
      {key:'deskripsi',label:'Deskripsi',type:'textarea',list:false},
    ],
    penghargaan: [
      {key:'nama_penghargaan',label:'Nama Penghargaan',type:'text',list:true,required:true},
      {key:'pemberi',label:'Pemberi',type:'text',list:true},
      {key:'tanggal',label:'Tanggal',type:'date',list:true},
      {key:'deskripsi',label:'Deskripsi',type:'textarea',list:false},
      {key:'file',label:'File',type:'text',list:false},
    ],
    prestasi: [
      {key:'nama_prestasi',label:'Nama Prestasi',type:'text',list:true,required:true},
      {key:'tingkat',label:'Tingkat',type:'text',list:true},
      {key:'tanggal',label:'Tanggal',type:'date',list:true},
      {key:'deskripsi',label:'Deskripsi',type:'textarea',list:false},
      {key:'file',label:'File',type:'text',list:false},
    ],
    promosi: [
      {key:'jabatan_lama',label:'Jabatan Lama',type:'text',list:true},
      {key:'jabatan_baru',label:'Jabatan Baru',type:'text',list:true,required:true},
      {key:'tanggal',label:'Tanggal',type:'date',list:true},
      {key:'sk_number',label:'No SK',type:'text',list:true},
      {key:'alasan',label:'Alasan',type:'textarea',list:false},
      {key:'notes',label:'Catatan',type:'textarea',list:false},
    ],
    mutasi: [
      {key:'unit_lama',label:'Unit Lama',type:'text',list:true},
      {key:'unit_baru',label:'Unit Baru',type:'text',list:true},
      {key:'lokasi_lama',label:'Lokasi Lama',type:'text',list:true},
      {key:'lokasi_baru',label:'Lokasi Baru',type:'text',list:true},
      {key:'tanggal',label:'Tanggal',type:'date',list:true},
      {key:'sk_number',label:'No SK',type:'text',list:true},
      {key:'alasan',label:'Alasan',type:'textarea',list:false},
    ],
    sp: [
      {key:'jenis_sp',label:'Jenis SP',type:'select',list:true,options:['SP1','SP2','SP3'],required:true},
      {key:'tanggal_surat',label:'Tgl Surat',type:'date',list:true},
      {key:'pelanggaran',label:'Pelanggaran',type:'textarea',list:false},
      {key:'sanksi',label:'Sanksi',type:'textarea',list:false},
      {key:'notes',label:'Catatan',type:'textarea',list:false},
      {key:'file',label:'File',type:'text',list:false},
    ],
    kontrak: [
      {key:'jenis_kontrak',label:'Jenis Kontrak',type:'text',list:true},
      {key:'nomor_kontrak',label:'No Kontrak',type:'text',list:true},
      {key:'tanggal_mulai',label:'Tgl Mulai',type:'date',list:true},
      {key:'tanggal_selesai',label:'Tgl Selesai',type:'date',list:true},
      {key:'file',label:'File',type:'text',list:false},
      {key:'notes',label:'Catatan',type:'textarea',list:false},
    ],
    mcu: [
      {key:'tanggal_mcu',label:'Tgl MCU',type:'date',list:true},
      {key:'penyedia',label:'Penyedia',type:'text',list:true},
      {key:'hasil',label:'Hasil',type:'textarea',list:false},
      {key:'file',label:'File',type:'text',list:false},
      {key:'catatan',label:'Catatan',type:'textarea',list:false},
    ],
  };

  const fetchData = useCallback(async () => {
    try {
      const res = await api.get('/employees', { params: { per_page: 50, page } });
      const d = res.data.data;
      setData(d.data || []);
      setLastPage(d.last_page || 1);
    } catch { showToast('Gagal memuat data pegawai', 'error'); }
    finally { setLoading(false); }
  }, [page, showToast]);

  useEffect(() => { setLoading(true); fetchData(); }, [fetchData]);

  useEffect(() => {
    api.get('/positions/list').then(res => {
      setPositions(res.data.data || []);
    }).catch(() => {});
    api.get('/employees', { params: { per_page: 200 } }).then(res => {
      setEmployeeList(res.data.data?.data || []);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!search.trim()) { setFiltered(data); return; }
    const q = search.toLowerCase();
    setFiltered(data.filter(e => {
      const pos = e.job_position?.nama || (typeof e.position === 'object' ? e.position?.nama : e.position);
      return (e.nik||'').toLowerCase().includes(q) ||
        (e.user?.name||'').toLowerCase().includes(q) ||
        (pos||'').toLowerCase().includes(q) ||
        (e.nip||'').toLowerCase().includes(q) ||
        (e.department||'').toLowerCase().includes(q);
    }));
  }, [search, data]);

  const openAdd = () => { setEditing(null); setForm(initForm(null)); setShowModal(true); setActiveTab('identitas'); };
  const openEdit = (item: EmployeeItem) => { setEditing(item); setForm(initForm(item)); setShowModal(true); setActiveTab('identitas'); };

  const handleSave = async () => {
    if (!form.name.trim()) { showToast('Nama harus diisi', 'error'); return; }
    if (!form.nik.trim()) { showToast('NIK harus diisi', 'error'); return; }
    setSaving(true);
    try {
      if (editing) {
        const payload: Record<string, unknown> = {};
        Object.entries(form).forEach(([k, v]) => { if (k !== 'email' && k !== 'password' && k !== 'name') payload[k] = v; });
        payload.name = form.name;
        await api.put(`/employees/${editing.id}`, payload);
        showToast('Data pegawai diperbarui', 'success');
      } else {
        if (!form.email.trim()) { showToast('Email harus diisi', 'error'); setSaving(false); return; }
        if (!form.password.trim()) { showToast('Password harus diisi', 'error'); setSaving(false); return; }
        const userRes = await api.post('/register', { name: form.name, email: form.email, password: form.password });
        const newUser = userRes.data?.data || userRes.data?.user;
        const userId = newUser?.id || newUser?.user?.id;
        if (!userId) throw new Error('Gagal membuat akun');
        const payload: Record<string, unknown> = { user_id: userId };
        Object.entries(form).forEach(([k, v]) => { if (k !== 'email' && k !== 'password' && k !== 'name' && k !== 'email') payload[k] = v; });
        payload.name = form.name;
        await api.post('/employees', payload);
        showToast('Pegawai baru ditambahkan', 'success');
      }
      setShowModal(false);
      fetchData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? (err as { response?: { data?: { message?: string } } }).response?.data?.message || err.message : 'Gagal menyimpan';
      showToast(msg, 'error');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.delete(`/employees/${confirmDelete.id}`);
      showToast('Data dihapus', 'success');
      fetchData();
    } catch { showToast('Gagal menghapus', 'error'); }
    finally { setConfirmDelete(null); }
  };

  const handleChange = (key: keyof EmployeeForm, value: string | boolean | number) => setForm({ ...form, [key]: value });

  const handleUploadFoto = async (file: File) => {
    setUploadingFoto(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/employees/upload-foto', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data.data?.url || res.data.data?.value || res.data.url;
      if (url) {
        setForm(prev => ({ ...prev, foto: url }));
        showToast('Foto berhasil diupload', 'success');
      } else {
        showToast('Gagal mendapatkan URL foto', 'error');
      }
    } catch {
      showToast('Gagal upload foto', 'error');
    } finally {
      setUploadingFoto(false);
    }
  };

  const genderOpts = ['L', 'P'];
  const maritalOpts = ['TK', 'K0', 'K1', 'K2', 'K3'];
  const pendidikanOpts = ['SD', 'SMP', 'SMA/SMK', 'D1', 'D2', 'D3', 'S1', 'S2', 'S3'];
  const statusOpts = ['PKWT', 'TETAP', 'HONORER', 'TRAINING'];
  const kerjaOpts = ['PKWT', 'TETAP', 'KONTRAK', 'TRAINING'];
  const golDarahOpts = ['A', 'B', 'AB', 'O'].flatMap(g => ['+', '-'].map(r => g + r));
  const agamaOpts = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'];
  const ptkpOpts = ['TK/0', 'TK/1', 'TK/2', 'TK/3', 'K/0', 'K/1', 'K/2', 'K/3'];
  const shiftOpts = ['Pagi', 'Siang', 'Malam', 'Flexible', 'Shift 3'];
  const hariKerjaOpts = ['Senin-Jumat', 'Senin-Sabtu', 'Senin-Kamis', 'Senin-Minggu'];

  const statusClass = (s?: string) => {
    if (s === 'TETAP') return 'badge-green';
    if (s === 'PKWT') return 'badge-blue';
    return 'badge-orange';
  };

  return (
    <div>
      <div className="page-header-modern">
        <h2>Data Pegawai</h2>
        <p>Kelola data seluruh pegawai</p>
      </div>

      <div className="filter-bar-modern">
        <div className="search-wrap">
          <input
            placeholder="Cari NIK, nama, jabatan, departemen..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <span className="filter-badge">{filtered.length} pegawai</span>
        {can('canCrud') && (
          <button className="btn btn-primary" onClick={openAdd}>
            + Tambah Pegawai
          </button>
        )}
      </div>

      {loading ? (
        <div className="loading-wrap"><div className="spinner" /><p>Memuat data...</p></div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Tidak ada data pegawai"
          description="Belum ada data pegawai yang tersimpan. Tambahkan pegawai baru untuk memulai."
          action={
            can('canCrud') ? <button className="btn btn-primary" onClick={openAdd}>+ Tambah Pegawai</button> : undefined
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="emp-table-wrap">
            <table className="emp-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>NIK</th>
                  <th>Nama</th>
                  <th>JK</th>
                  <th>Jabatan</th>
                  <th>Grade</th>
                  <th>Status</th>
                  <th>Telepon</th>
                  <th>Aktif</th>
                  <th className="col-actions">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, idx) => (
                  <tr key={item.id} onClick={() => setDetail(item)}>
                    <td>{idx + 1}</td>
                    <td style={{fontFamily:'Courier New, monospace', fontWeight:600, fontSize:12}}>{item.nik}</td>
                    <td style={{fontWeight:600}}>{item.user?.name || '-'}</td>
                    <td>{item.gender === 'L' ? 'L' : item.gender === 'P' ? 'P' : '-'}</td>
                    <td>{item.job_position?.nama || (typeof item.position === 'object' ? item.position?.nama : item.position) || '-'}</td>
                    <td>
                      {item.grade_info ? (
                        <span
                          className="grade-badge"
                          style={{background: gradeColor(item.grade_info.grade_code)+'1a', color: gradeColor(item.grade_info.grade_code)}}
                        >
                          {item.grade_info.grade_code}
                        </span>
                      ) : item.grade ? (
                        <span className="text-muted text-sm">{item.grade}</span>
                      ) : '-'}
                    </td>
                    <td><span className={`badge ${statusClass(item.employment_status)}`}>{item.employment_status || '-'}</span></td>
                    <td>{item.phone || '-'}</td>
                    <td>{item.is_active ? <span className="badge badge-green">Aktif</span> : <span className="badge badge-red">Nonaktif</span>}</td>
                    <td className="col-actions" onClick={e => e.stopPropagation()}>
                      {can('canCrud') && (
                        <button className="btn btn-outline btn-sm" onClick={() => openEdit(item)} style={{marginRight:4}}>
                          Edit
                        </button>
                      )}
                      {can('canDelete') && (
                        <button className="btn btn-danger btn-sm" onClick={() => setConfirmDelete(item)}>
                          Hapus
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="emp-card-list">
            {filtered.map(item => (
              <div key={item.id} className="emp-card" onClick={() => setDetail(item)}>
                <div className="emp-card-header">
                  <div>
                    <div className="emp-card-name">{item.user?.name || '-'}</div>
                    <div className="emp-card-nik">{item.nik}</div>
                  </div>
                  <span className={`badge ${statusClass(item.employment_status)}`}>{item.employment_status || '-'}</span>
                </div>
                <div className="emp-card-body">
                  <div className="emp-card-field">
                    <span className="emp-card-field-label">Jabatan</span>
                    <span className="emp-card-field-value">{item.job_position?.nama || (typeof item.position === 'object' ? item.position?.nama : item.position) || '-'}</span>
                  </div>
                  <div className="emp-card-field">
                    <span className="emp-card-field-label">Departemen</span>
                    <span className="emp-card-field-value">{item.department || '-'}</span>
                  </div>
                  <div className="emp-card-field">
                    <span className="emp-card-field-label">JK</span>
                    <span className="emp-card-field-value">{item.gender === 'L' ? 'Laki-laki' : item.gender === 'P' ? 'Perempuan' : '-'}</span>
                  </div>
                  <div className="emp-card-field">
                    <span className="emp-card-field-label">Telepon</span>
                    <span className="emp-card-field-value">{item.phone || '-'}</span>
                  </div>
                  <div className="emp-card-field">
                    <span className="emp-card-field-label">Status</span>
                    <span className="emp-card-field-value">{item.is_active ? 'Aktif' : 'Nonaktif'}</span>
                  </div>
                </div>
                <div className="emp-card-actions" onClick={e => e.stopPropagation()}>
                  {can('canCrud') && (
                    <button className="btn btn-outline btn-sm" onClick={() => openEdit(item)}>Edit</button>
                  )}
                  {can('canDelete') && (
                    <button className="btn btn-danger btn-sm" onClick={() => setConfirmDelete(item)}>Hapus</button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {lastPage > 1 && (
            <div className="pagination-modern">
              {Array.from({length: lastPage}, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Detail Modal */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `Detail: ${detail.user?.name || detail.nik}` : ''}
        width={750}
        footer={
          <button className="btn btn-outline" onClick={() => setDetail(null)}>Tutup</button>
        }
      >
        {detail && (
          <>
            <div className="tab-bar-modern">
              {['personal','pekerjaan','grade','riwayat'].map(t => (
                <button
                  key={t}
                  className={`tab-btn-modern ${detailTab === t ? 'active' : ''}`}
                  onClick={() => setDetailTab(t)}
                >
                  {{personal:'Personal', pekerjaan:'Pekerjaan', grade:'Grade Gaji', riwayat:'Riwayat'}[t]}
                </button>
              ))}
            </div>

            {detailTab === 'personal' && (
              <div>
                <div className="detail-section">
                  <div className="detail-section-title">Data Diri</div>
                  <div className="detail-grid">
                    <div className="detail-item"><span className="detail-item-label">NIK</span><span className="detail-item-value">{fmt(detail.nik)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">NIP</span><span className="detail-item-value">{fmt(detail.nip)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Nama Lengkap</span><span className="detail-item-value">{detail.user?.name || '-'}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Email</span><span className="detail-item-value">{detail.user?.email || '-'}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Tempat/Tgl Lahir</span><span className="detail-item-value">{detail.place_of_birth ? `${detail.place_of_birth}, ${detail.date_of_birth||''}` : fmt(detail.date_of_birth)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Jenis Kelamin</span><span className="detail-item-value">{detail.gender === 'L' ? 'Laki-laki' : detail.gender === 'P' ? 'Perempuan' : '-'}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Agama</span><span className="detail-item-value">{fmt(detail.religion)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Gol. Darah</span><span className="detail-item-value">{fmt(detail.golongan_darah)}</span></div>
                  </div>
                </div>
                <div className="detail-section">
                  <div className="detail-section-title">Keluarga</div>
                  <div className="detail-grid">
                    <div className="detail-item"><span className="detail-item-label">Status</span><span className="detail-item-value">{fmt(detail.marital_status)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Jumlah Anak</span><span className="detail-item-value">{detail.jumlah_anak ?? 0}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Pasangan</span><span className="detail-item-value">{fmt(detail.nama_pasangan)}</span></div>
                  </div>
                </div>
                <div className="detail-section">
                  <div className="detail-section-title">Pendidikan</div>
                  <div className="detail-grid">
                    <div className="detail-item"><span className="detail-item-label">Pendidikan</span><span className="detail-item-value">{fmt(detail.pendidikan)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Jurusan</span><span className="detail-item-value">{fmt(detail.jurusan)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Universitas</span><span className="detail-item-value">{fmt(detail.universitas)}</span></div>
                  </div>
                </div>
                <div className="detail-section">
                  <div className="detail-section-title">Kontak & Alamat</div>
                  <div className="detail-grid">
                    <div className="detail-item"><span className="detail-item-label">Telepon</span><span className="detail-item-value">{fmt(detail.phone)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Alamat</span><span className="detail-item-value">{fmt(detail.address)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Kecamatan</span><span className="detail-item-value">{fmt(detail.kecamatan)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Kabupaten</span><span className="detail-item-value">{fmt(detail.kabupaten)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Provinsi</span><span className="detail-item-value">{fmt(detail.provinsi)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Kode Pos</span><span className="detail-item-value">{fmt(detail.kode_pos)}</span></div>
                  </div>
                </div>
              </div>
            )}

            {detailTab === 'pekerjaan' && (
              <div>
                <div className="detail-section">
                  <div className="detail-section-title">Informasi Pekerjaan</div>
                  <div className="detail-grid">
                    <div className="detail-item"><span className="detail-item-label">Jabatan</span><span className="detail-item-value">{detail.job_position?.nama || (typeof detail.position === 'object' ? detail.position?.nama : detail.position) || '-'}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Departemen</span><span className="detail-item-value">{fmt(detail.department)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Lokasi Kerja</span><span className="detail-item-value">{fmt(detail.lokasi_kerja)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Cabang</span><span className="detail-item-value">{fmt(detail.cabang)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Unit Kerja</span><span className="detail-item-value">{fmt(detail.unit_kerja)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Shift</span><span className="detail-item-value">{fmt(detail.shift_kerja)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Hari Kerja</span><span className="detail-item-value">{fmt(detail.hari_kerja)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Atasan Langsung</span><span className="detail-item-value">{detail.atasan_langsung?.user?.name || '-'}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Direktur Pembina</span><span className="detail-item-value">{fmt(detail.direktur_pembina)}</span></div>
                  </div>
                </div>
                <div className="detail-section">
                  <div className="detail-section-title">Status Kepegawaian</div>
                  <div className="detail-grid">
                    <div className="detail-item"><span className="detail-item-label">Status Pegawai</span><span className="detail-item-value">{fmt(detail.status_pegawai)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Status Kerja</span><span className="detail-item-value">{fmt(detail.status_kerja)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Status Kepegawaian</span><span className="detail-item-value">{fmt(detail.employment_status)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Tgl Masuk</span><span className="detail-item-value">{fmt(detail.join_date)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Masa Percobaan</span><span className="detail-item-value">{detail.masa_percobaan ? `${detail.masa_percobaan} bln` : '-'}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Masa Kontrak</span><span className="detail-item-value">{detail.masa_kontrak ? `${detail.masa_kontrak} bln` : '-'}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Masa Kerja</span><span className="detail-item-value">{getMasaKerja(detail)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Tgl PKWT</span><span className="detail-item-value">{fmt(detail.tanggal_pkwt)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Tgl Tetap</span><span className="detail-item-value">{fmt(detail.tanggal_tetap)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Tgl Keluar</span><span className="detail-item-value">{fmt(detail.tanggal_keluar)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Tgl Pensiun</span><span className="detail-item-value">{fmt(detail.tanggal_pensiun)}</span></div>
                    <div className="detail-item full-width"><span className="detail-item-label">Alasan Resign</span><span className="detail-item-value">{fmt(detail.alasan_resign)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Training</span><span className="detail-item-value">{detail.training_mulai ? `${detail.training_mulai} - ${detail.training_selesai||''}` : '-'}</span></div>
                    <div className="detail-item"><span className="detail-item-label">PKWT</span><span className="detail-item-value">{detail.pkwt_mulai ? `${detail.pkwt_mulai} - ${detail.pkwt_selesai||''}` : '-'}</span></div>
                    <div className="detail-item full-width"><span className="detail-item-label">Evaluasi</span><span className="detail-item-value">{fmt(detail.evaluasi)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Kalender Nasional</span><span className="detail-item-value">{fmt(detail.kalender_nasional)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Kalender Internal</span><span className="detail-item-value">{fmt(detail.kalender_internal)}</span></div>
                    <div className="detail-item"><span className="detail-item-label">Aktif</span><span className="detail-item-value">{detail.is_active ? 'Ya' : 'Tidak'}</span></div>
                  </div>
                </div>
              </div>
            )}

            {detailTab === 'grade' && (
              <div>
                {detail.grade_info ? (
                  <>
                    <div style={{display:'flex',alignItems:'center',gap:14,marginBottom:18}}>
                      <span
                        style={{
                          background: gradeColor(detail.grade_info.grade_code)+'1a',
                          color: gradeColor(detail.grade_info.grade_code),
                          padding: '6px 18px',
                          borderRadius: 8,
                          fontWeight: 800,
                          fontSize: 22,
                        }}
                      >
                        {detail.grade_info.grade_code}
                      </span>
                      <div>
                        <div style={{fontSize:16,fontWeight:700,color:'#1e293b'}}>{detail.grade_info.tier_name}</div>
                        <div style={{fontSize:12,color:'#94a3b8'}}>Masa Kerja: {detail.grade_info.tahun_kerja} tahun</div>
                      </div>
                    </div>
                    <div className="detail-section">
                      <div className="detail-section-title">Range Gaji</div>
                      <div className="detail-grid">
                        <div className="detail-item"><span className="detail-item-label">Min Gaji</span><span className="detail-item-value">Rp {Number(detail.grade_info.min_gaji).toLocaleString('id-ID')}</span></div>
                        <div className="detail-item"><span className="detail-item-label">Max Gaji</span><span className="detail-item-value">Rp {Number(detail.grade_info.max_gaji).toLocaleString('id-ID')}</span></div>
                        <div className="detail-item"><span className="detail-item-label">Gaji Pokok</span><span className="detail-item-value">Rp {Number(detail.grade_info.gaji_pokok).toLocaleString('id-ID')}</span></div>
                      </div>
                    </div>
                    <div className="detail-section">
                      <div className="detail-section-title">Tunjangan Grade</div>
                      <div className="detail-grid">
                        {Object.entries(detail.grade_info.allowances).map(([k, v]) => (
                          <div className="detail-item" key={k}>
                            <span className="detail-item-label">{k.replace('tunj_','Tunj ').replace(/_/g,' ')}</span>
                            <span className="detail-item-value">Rp {Number(v).toLocaleString('id-ID')}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="detail-section">
                      <div className="detail-section-title">Benefit Pegawai</div>
                      <BenefitBadges gradeCode={detail.grade_info.grade_code} />
                    </div>
                  </>
                ) : (
                  <EmptyState
                    title="Belum ada grade"
                    description="Tentukan posisi/master jabatan untuk melihat grade gaji"
                  />
                )}
              </div>
            )}

            {detailTab === 'riwayat' && (
              <div>
                <div className="tab-bar-modern" style={{marginBottom:14}}>
                  {RIWAYAT_TYPES.map(r => (
                    <button
                      key={r.key}
                      className={`tab-btn-modern ${riwayatType === r.key ? 'active' : ''}`}
                      onClick={() => setRiwayatType(r.key)}
                      style={{flex:'none',padding:'7px 12px',fontSize:11}}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
                  <span style={{fontSize:13,fontWeight:700,color:'#334155'}}>
                    Riwayat {riwayatLabel(riwayatType)}
                  </span>
                  {can('canCrud') && !isSalaryRelated(riwayatType) && (
                    <button className="btn btn-primary btn-sm" onClick={openAddRiwayat}>+ Tambah</button>
                  )}
                </div>
                {isSalaryRelated(riwayatType) && (
                  <div className="info-box">
                    <p>Data {riwayatLabel(riwayatType)} dikelola melalui menu <strong>Grade Gaji</strong> - Setting Pegawai / Master Jabatan. Riwayat ini bersifat read-only.</p>
                  </div>
                )}
                {riwayatLoading[riwayatType] ? (
                  <div className="loading-wrap" style={{padding:20}}><div className="spinner" /></div>
                ) : (riwayatData[riwayatType] || []).length === 0 ? (
                  <div style={{padding:'24px 0',textAlign:'center',color:'#94a3b8'}}>
                    <p style={{fontSize:13}}>Belum ada data riwayat {riwayatLabel(riwayatType)}</p>
                    {isSalaryRelated(riwayatType) && (
                      <p style={{fontSize:12,marginTop:6}}>Data {riwayatLabel(riwayatType)} pegawai dikelola melalui menu Grade Gaji</p>
                    )}
                  </div>
                ) : (
                  <div className="emp-table-wrap">
                    <table className="emp-table" style={{fontSize:12}}>
                      <thead>
                        <tr>
                          <th>#</th>
                          {RIWAYAT_FIELDS[riwayatType]?.filter(f => f.list).slice(0, 4).map(f => <th key={f.key}>{f.label}</th>)}
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(riwayatData[riwayatType] || []).map((item: any, idx: number) => (
                          <tr key={item.id}>
                            <td>{idx + 1}</td>
                            {RIWAYAT_FIELDS[riwayatType]?.filter(f => f.list).slice(0, 4).map(f => (
                              <td key={f.key}>{f.render ? f.render(item[f.key]) : (item[f.key] ?? '-')}</td>
                            ))}
                            <td>
                              {isSalaryRelated(riwayatType) ? (
                                <span className="badge badge-blue" style={{fontSize:10}}>Via Grade Gaji</span>
                              ) : (
                                <>
                                  {can('canCrud') && <button className="btn btn-outline btn-sm" onClick={() => openEditRiwayat(item)} style={{marginRight:4}}>Edit</button>}
                                  {can('canDelete') && <button className="btn btn-danger btn-sm" onClick={() => handleRiwayatDelete(item)}>Hapus</button>}
                                </>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </Modal>

      {/* Form Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editing ? 'Edit Pegawai' : 'Tambah Pegawai Baru'}
        width={820}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setShowModal(false)}>Batal</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </>
        }
      >
        <div className="tab-bar-modern">
          {['identitas','alamat','kepegawaian','organisasi','gradegaji','rekening'].map(t => (
            <button
              key={t}
              className={`tab-btn-modern ${activeTab === t ? 'active' : ''}`}
              onClick={() => setActiveTab(t)}
              style={{flex:'none',padding:'8px 14px',fontSize:11}}
            >
              {{identitas:'Identitas', alamat:'Alamat & Keluarga', kepegawaian:'Kepegawaian', organisasi:'Organisasi', gradegaji:'Grade Gaji', rekening:'Rekening'}[t]}
            </button>
          ))}
        </div>

        {/* Tab: Identitas */}
        {activeTab === 'identitas' && (
          <div>
            {!editing && (
              <div className="form-section-title">Akun Login</div>
            )}
            {!editing && (
              <div className="form-row">
                <div className="form-group">
                  <label>Email (untuk login) *</label>
                  <input className="form-input" type="email" value={form.email}
                    onChange={e => handleChange('email', e.target.value)} placeholder="email@example.com" />
                </div>
                <div className="form-group">
                  <label>Password (untuk login) *</label>
                  <input className="form-input" type="password" value={form.password}
                    onChange={e => handleChange('password', e.target.value)} placeholder="password" />
                </div>
              </div>
            )}
            <div className="form-section-title">Data Diri</div>
            <div className="form-row">
              <div className="form-group">
                <label>Nama Lengkap *</label>
                <input className="form-input" value={form.name}
                  onChange={e => handleChange('name', e.target.value)} placeholder="Nama lengkap" />
              </div>
              <div className="form-group">
                <label>NIK *</label>
                <input className="form-input" value={form.nik}
                  onChange={e => handleChange('nik', e.target.value)} placeholder="Nomor Induk Karyawan" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>NIP</label>
                <input className="form-input" value={form.nip}
                  onChange={e => handleChange('nip', e.target.value)} placeholder="NIP (jika ada)" />
              </div>
              <div className="form-group">
                <label>Jenis Kelamin</label>
                <select className="form-select" value={form.gender}
                  onChange={e => handleChange('gender', e.target.value)}>
                  <option value="">Pilih</option>
                  {genderOpts.map(o => <option key={o} value={o}>{o === 'L' ? 'Laki-laki' : 'Perempuan'}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Tempat Lahir</label>
                <input className="form-input" value={form.place_of_birth}
                  onChange={e => handleChange('place_of_birth', e.target.value)} placeholder="Tempat lahir" />
              </div>
              <div className="form-group">
                <label>Tanggal Lahir</label>
                <input className="form-input" type="date" value={form.date_of_birth}
                  onChange={e => handleChange('date_of_birth', e.target.value)} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Agama</label>
                <select className="form-select" value={form.religion}
                  onChange={e => handleChange('religion', e.target.value)}>
                  <option value="">Pilih</option>
                  {agamaOpts.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Golongan Darah</label>
                <select className="form-select" value={form.golongan_darah}
                  onChange={e => handleChange('golongan_darah', e.target.value)}>
                  <option value="">Pilih</option>
                  {golDarahOpts.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>No. Telepon</label>
                <input className="form-input" value={form.phone}
                  onChange={e => handleChange('phone', e.target.value)} placeholder="No. telepon" />
              </div>
              <div className="form-group">
                <label>Foto</label>
                <div className="foto-upload">
                  {form.foto && (
                    <img src={form.foto} alt="foto" className="foto-preview" />
                  )}
                  <div className="foto-controls">
                    <input type="file" accept="image/*" onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadFoto(file);
                    }} disabled={uploadingFoto} />
                    {uploadingFoto && <span className="spinner" style={{width:16,height:16}} />}
                    {form.foto && (
                      <button type="button" className="btn btn-outline btn-sm"
                        onClick={() => setForm(prev => ({...prev, foto: ''}))}>Hapus</button>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Pendidikan</label>
                <select className="form-select" value={form.pendidikan}
                  onChange={e => handleChange('pendidikan', e.target.value)}>
                  <option value="">Pilih</option>
                  {pendidikanOpts.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Jurusan</label>
                <input className="form-input" value={form.jurusan}
                  onChange={e => handleChange('jurusan', e.target.value)} placeholder="Jurusan" />
              </div>
            </div>
            <div className="form-group">
              <label>Universitas</label>
              <input className="form-input" value={form.universitas}
                onChange={e => handleChange('universitas', e.target.value)} placeholder="Nama universitas" />
            </div>
            <div className="form-section-title">Master Jabatan</div>
            <div className="form-group">
              <label>Master Jabatan</label>
              <select className="form-select" value={form.position_id}
                onChange={e => {
                  handleChange('position_id', e.target.value);
                  if (!e.target.value) {
                    handleChange('position', '');
                  } else {
                    const p = positions.find(p => p.id === Number(e.target.value));
                    if (p) handleChange('position', p.nama);
                  }
                }}>
                <option value="">Pilih Jabatan (master)</option>
                {positions.map(p => <option key={p.id} value={p.id}>{p.nama}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Alamat</label>
              <textarea className="form-textarea" value={form.address}
                onChange={e => handleChange('address', e.target.value)} placeholder="Alamat lengkap" rows={2} />
            </div>
          </div>
        )}

        {/* Tab: Alamat & Keluarga */}
        {activeTab === 'alamat' && (
          <div>
            <div className="form-section-title">Detail Alamat</div>
            <div className="form-row">
              <div className="form-group">
                <label>Kecamatan</label>
                <input className="form-input" value={form.kecamatan}
                  onChange={e => handleChange('kecamatan', e.target.value)} placeholder="Kecamatan" />
              </div>
              <div className="form-group">
                <label>Kabupaten</label>
                <input className="form-input" value={form.kabupaten}
                  onChange={e => handleChange('kabupaten', e.target.value)} placeholder="Kabupaten/Kota" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Provinsi</label>
                <input className="form-input" value={form.provinsi}
                  onChange={e => handleChange('provinsi', e.target.value)} placeholder="Provinsi" />
              </div>
              <div className="form-group">
                <label>Kode Pos</label>
                <input className="form-input" value={form.kode_pos}
                  onChange={e => handleChange('kode_pos', e.target.value)} placeholder="Kode pos" />
              </div>
            </div>
            <div className="form-section-title">Status Keluarga</div>
            <div className="form-row">
              <div className="form-group">
                <label>Status Pernikahan</label>
                <select className="form-select" value={form.marital_status}
                  onChange={e => handleChange('marital_status', e.target.value)}>
                  <option value="">Pilih</option>
                  {maritalOpts.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Jumlah Anak</label>
                <input className="form-input" type="number" min="0" value={form.jumlah_anak}
                  onChange={e => handleChange('jumlah_anak', e.target.value)} placeholder="Jumlah anak" />
              </div>
            </div>
            <div className="form-group">
              <label>Nama Pasangan</label>
              <input className="form-input" value={form.nama_pasangan}
                onChange={e => handleChange('nama_pasangan', e.target.value)} placeholder="Nama pasangan (jika sudah menikah)" />
            </div>
          </div>
        )}

        {/* Tab: Kepegawaian */}
        {activeTab === 'kepegawaian' && (
          <div>
            <div className="form-section-title">Status</div>
            <div className="form-row">
              <div className="form-group">
                <label>Status Pegawai</label>
                <select className="form-select" value={form.status_pegawai}
                  onChange={e => handleChange('status_pegawai', e.target.value)}>
                  <option value="">Pilih</option>
                  {statusOpts.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Status Kepegawaian</label>
                <select className="form-select" value={form.employment_status}
                  onChange={e => handleChange('employment_status', e.target.value)}>
                  <option value="">Pilih</option>
                  {statusOpts.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Status Kerja</label>
                <select className="form-select" value={form.status_kerja}
                  onChange={e => handleChange('status_kerja', e.target.value)}>
                  <option value="">Pilih</option>
                  {kerjaOpts.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Status Aktif</label>
                <select className="form-select" value={String(form.is_active)}
                  onChange={e => handleChange('is_active', e.target.value === 'true')}>
                  <option value="true">Aktif</option>
                  <option value="false">Nonaktif</option>
                </select>
              </div>
            </div>
            <div className="form-section-title">Posisi</div>
            <div className="form-row">
              <div className="form-group">
                <label>Jabatan (manual)</label>
                <input className="form-input" value={form.position}
                  onChange={e => handleChange('position', e.target.value)} placeholder="Jabatan / Posisi (manual)"
                  disabled={!!form.position_id} />
                {!!form.position_id && <small style={{fontSize:10,color:'#94a3b8'}}>Jabatan diisi otomatis dari Master Jabatan.</small>}
              </div>
              <div className="form-group">
                <label>Departemen</label>
                <input className="form-input" value={form.department}
                  onChange={e => handleChange('department', e.target.value)} placeholder="Departemen" />
              </div>
            </div>
            <div className="form-section-title">Tanggal Penting</div>
            <div className="form-row">
              <div className="form-group">
                <label>Tanggal Masuk</label>
                <input className="form-input" type="date" value={form.join_date}
                  onChange={e => handleChange('join_date', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Grade (manual)</label>
                <input className="form-input" value={form.grade}
                  onChange={e => handleChange('grade', e.target.value)} placeholder="Grade (jika tidak pakai master)" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Masa Percobaan (bulan)</label>
                <input className="form-input" type="number" min="0" value={form.masa_percobaan}
                  onChange={e => handleChange('masa_percobaan', e.target.value)} placeholder="Masa percobaan" />
              </div>
              <div className="form-group">
                <label>Masa Kontrak (bulan)</label>
                <input className="form-input" type="number" min="0" value={form.masa_kontrak}
                  onChange={e => handleChange('masa_kontrak', e.target.value)} placeholder="Masa kontrak" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Tanggal PKWT</label>
                <input className="form-input" type="date" value={form.tanggal_pkwt}
                  onChange={e => handleChange('tanggal_pkwt', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Tanggal Tetap</label>
                <input className="form-input" type="date" value={form.tanggal_tetap}
                  onChange={e => handleChange('tanggal_tetap', e.target.value)} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Tanggal Keluar</label>
                <input className="form-input" type="date" value={form.tanggal_keluar}
                  onChange={e => handleChange('tanggal_keluar', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Tanggal Pensiun</label>
                <input className="form-input" type="date" value={form.tanggal_pensiun}
                  onChange={e => handleChange('tanggal_pensiun', e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label>Alasan Resign</label>
              <input className="form-input" value={form.alasan_resign}
                onChange={e => handleChange('alasan_resign', e.target.value)} placeholder="Alasan keluar/resign" />
            </div>
            <div className="form-section-title">Riwayat Kontrak & Training</div>
            <div className="form-row">
              <div className="form-group">
                <label>Training Mulai</label>
                <input className="form-input" type="date" value={form.training_mulai}
                  onChange={e => handleChange('training_mulai', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Training Selesai</label>
                <input className="form-input" type="date" value={form.training_selesai}
                  onChange={e => handleChange('training_selesai', e.target.value)} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Perpanjangan Training (bulan)</label>
                <input className="form-input" type="number" min="0" value={form.perpanjangan_training}
                  onChange={e => handleChange('perpanjangan_training', e.target.value)} />
              </div>
              <div className="form-group">
                <label>PKWT Mulai</label>
                <input className="form-input" type="date" value={form.pkwt_mulai}
                  onChange={e => handleChange('pkwt_mulai', e.target.value)} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>PKWT Selesai</label>
                <input className="form-input" type="date" value={form.pkwt_selesai}
                  onChange={e => handleChange('pkwt_selesai', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Perpanjangan PKWT (bulan)</label>
                <input className="form-input" type="number" min="0" value={form.perpanjangan_pkwt}
                  onChange={e => handleChange('perpanjangan_pkwt', e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label>Evaluasi</label>
              <textarea className="form-textarea" value={form.evaluasi}
                onChange={e => handleChange('evaluasi', e.target.value)} placeholder="Catatan evaluasi" rows={2} />
            </div>
          </div>
        )}

        {/* Tab: Organisasi */}
        {activeTab === 'organisasi' && (
          <div>
            <div className="form-section-title">Penempatan</div>
            <div className="form-row">
              <div className="form-group">
                <label>Lokasi Kerja</label>
                <input className="form-input" value={form.lokasi_kerja}
                  onChange={e => handleChange('lokasi_kerja', e.target.value)} placeholder="Lokasi kerja" />
              </div>
              <div className="form-group">
                <label>Cabang</label>
                <input className="form-input" value={form.cabang}
                  onChange={e => handleChange('cabang', e.target.value)} placeholder="Cabang" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Unit Kerja</label>
                <input className="form-input" value={form.unit_kerja}
                  onChange={e => handleChange('unit_kerja', e.target.value)} placeholder="Unit kerja" />
              </div>
              <div className="form-group">
                <label>Atasan Langsung</label>
                <select className="form-select" value={form.atasan_langsung_id}
                  onChange={e => handleChange('atasan_langsung_id', e.target.value)}>
                  <option value="">Pilih atasan</option>
                  {employeeList.filter(e => e.id !== editing?.id).map(e => (
                    <option key={e.id} value={e.id}>{e.user?.name || e.nik} ({e.nik})</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Direktur Pembina</label>
                <input className="form-input" value={form.direktur_pembina}
                  onChange={e => handleChange('direktur_pembina', e.target.value)} placeholder="Nama direktur pembina" />
              </div>
              <div className="form-group">
                <label>Shift Kerja</label>
                <select className="form-select" value={form.shift_kerja}
                  onChange={e => handleChange('shift_kerja', e.target.value)}>
                  <option value="">Pilih</option>
                  {shiftOpts.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Hari Kerja</label>
                <select className="form-select" value={form.hari_kerja}
                  onChange={e => handleChange('hari_kerja', e.target.value)}>
                  <option value="">Pilih</option>
                  {hariKerjaOpts.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Kalender Nasional</label>
                <input className="form-input" value={form.kalender_nasional}
                  onChange={e => handleChange('kalender_nasional', e.target.value)} placeholder="Kalender nasional" />
              </div>
            </div>
            <div className="form-group">
              <label>Kalender Internal</label>
              <input className="form-input" value={form.kalender_internal}
                onChange={e => handleChange('kalender_internal', e.target.value)} placeholder="Kalender internal perusahaan" />
            </div>
          </div>
        )}

        {/* Tab: Grade Gaji */}
        {activeTab === 'gradegaji' && (
          <div>
            <div className="info-box">
              <p>Informasi grade gaji otomatis berdasarkan master jabatan yang dipilih. Grade akan terisi saat pegawai memiliki posisi/jabatan master yang sesuai.</p>
            </div>
            {form.position_id ? (
              <div style={{background:'#f8fafc',borderRadius:10,padding:16,marginBottom:16,border:'1px solid #e2e8f0'}}>
                <div style={{display:'flex',gap:12,alignItems:'center'}}>
                  <span style={{fontWeight:700,fontSize:14,color:'#1e293b'}}>Jabatan Terpilih:</span>
                  <span style={{fontWeight:600,color:'#1E88E5'}}>{positions.find(p => p.id === Number(form.position_id))?.nama || '-'}</span>
                </div>
                <p style={{fontSize:12,color:'#94a3b8',marginTop:8}}>
                  Grade akan dihitung otomatis berdasarkan masa kerja saat data disimpan. Cek tab Grade Gaji di detail pegawai setelah menyimpan.
                </p>
              </div>
            ) : (
              <div style={{padding:'20px 0',textAlign:'center',color:'#94a3b8'}}>
                <p style={{fontSize:13}}>Pilih Master Jabatan di tab Identitas untuk melihat informasi grade.</p>
              </div>
            )}
            <div className="form-section-title">Pinjaman Qardhul Hasan</div>
            <div className="form-group">
              <label>Saldo Limit Qardhul Hasan</label>
              <input className="form-input" type="number" min="0" value={form.saldo_limit_qardhul}
                onChange={e => handleChange('saldo_limit_qardhul', e.target.value)} placeholder="Batas maksimal pinjaman" />
              <span style={{fontSize:11,color:'#94a3b8'}}>Batas maksimum pinjaman qardhul hasan per karyawan</span>
            </div>
            <div className="form-group">
              <label className="checkbox-modern">
                <input type="checkbox" checked={form.potong_zakat}
                  onChange={e => handleChange('potong_zakat', e.target.checked)} />
                Potong Zakat
              </label>
            </div>
            {editing && (
              <div className="form-group">
                <label>Masa Kerja</label>
                <div style={{background:'#f1f5f9',borderRadius:10,padding:'9px 13px',fontWeight:700,color:'#1E88E5',fontSize:14}}>
                  {getMasaKerja(editing)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab: Rekening */}
        {activeTab === 'rekening' && (
          <div>
            <div className="form-section-title">Informasi Bank</div>
            <div className="form-row">
              <div className="form-group">
                <label>Nama Bank</label>
                <input className="form-input" value={form.bank_name}
                  onChange={e => handleChange('bank_name', e.target.value)} placeholder="Nama bank" />
              </div>
              <div className="form-group">
                <label>No. Rekening</label>
                <input className="form-input" value={form.bank_account}
                  onChange={e => handleChange('bank_account', e.target.value)} placeholder="Nomor rekening" />
              </div>
            </div>
            <div className="form-section-title">BPJS & Pajak</div>
            <div className="form-row">
              <div className="form-group">
                <label>BPJS Kesehatan</label>
                <input className="form-input" value={form.bpjs_kesehatan}
                  onChange={e => handleChange('bpjs_kesehatan', e.target.value)} placeholder="No. BPJS Kesehatan" />
              </div>
              <div className="form-group">
                <label>BPJS Ketenagakerjaan</label>
                <input className="form-input" value={form.bpjs_ketenagakerjaan}
                  onChange={e => handleChange('bpjs_ketenagakerjaan', e.target.value)} placeholder="No. BPJS Ketenagakerjaan" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>NPWP</label>
                <input className="form-input" value={form.npwp}
                  onChange={e => handleChange('npwp', e.target.value)} placeholder="NPWP" />
              </div>
              <div className="form-group">
                <label>PTKP Status</label>
                <select className="form-select" value={form.ptkp_status}
                  onChange={e => handleChange('ptkp_status', e.target.value)}>
                  <option value="">Pilih</option>
                  {ptkpOpts.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Riwayat Form Modal */}
      <Modal
        open={showRiwayatModal}
        onClose={() => setShowRiwayatModal(false)}
        title={`${editingRiwayat ? 'Edit' : 'Tambah'} Riwayat ${riwayatLabel(riwayatType)}`}
        width={600}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setShowRiwayatModal(false)}>Batal</button>
            <button className="btn btn-primary" onClick={handleRiwayatSave} disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </>
        }
      >
        <div className="form-row">
          {(RIWAYAT_FIELDS[riwayatType] || []).filter(f => f.type !== 'textarea').map(f => (
            <div className="form-group" key={f.key} style={f.type === 'checkbox' ? {gridColumn:'1/-1'} : {}}>
              <label>{f.label}{f.required ? ' *' : ''}</label>
              {f.type === 'select' ? (
                <select className="form-select" value={riwayatForm[f.key] ?? ''} onChange={e => handleRiwayatChange(f.key, e.target.value)}>
                  <option value="">Pilih</option>
                  {(f.options || []).map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : f.type === 'number' ? (
                <input className="form-input" type="number" value={riwayatForm[f.key] ?? ''} onChange={e => handleRiwayatChange(f.key, e.target.value)} />
              ) : f.type === 'date' ? (
                <input className="form-input" type="date" value={riwayatForm[f.key] ?? ''} onChange={e => handleRiwayatChange(f.key, e.target.value)} />
              ) : (
                <input className="form-input" value={riwayatForm[f.key] ?? ''} onChange={e => handleRiwayatChange(f.key, e.target.value)} placeholder={f.label} />
              )}
            </div>
          ))}
        </div>
        {(RIWAYAT_FIELDS[riwayatType] || []).filter(f => f.type === 'textarea').map(f => (
          <div className="form-group" key={f.key}>
            <label>{f.label}</label>
            <textarea className="form-textarea" value={riwayatForm[f.key] ?? ''} onChange={e => handleRiwayatChange(f.key, e.target.value)} placeholder={f.label} rows={3} />
          </div>
        ))}
      </Modal>

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={!!confirmDelete}
        title="Hapus Pegawai"
        message={`Yakin ingin menghapus pegawai ${confirmDelete?.user?.name || confirmDelete?.nik}? Tindakan ini tidak dapat dibatalkan.`}
        confirmText="Hapus"
        cancelText="Batal"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
