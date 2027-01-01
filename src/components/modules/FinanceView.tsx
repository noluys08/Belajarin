import React, { useMemo, useState } from 'react';
import {
  Bell,
  Download,
  ExternalLink,
  Plus,
  Printer,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BelajarinDataset } from '../../hooks/useBelajarinData';
import type {
  BillingRecord,
  PaymentMethod,
  PaymentStatus,
  PaymentTransaction,
  PaymentType,
} from '../../types/models';
import {
  computeBillingStatus,
  currentMonthKey,
  downloadCSV,
  formatDateID,
  formatIDR,
  sanitizePhoneForWhatsApp,
  todayISO,
} from '../../lib/format';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  StatusLabel,
  inputCls,
  selectCls,
} from '../ui/Primitives';

interface Props {
  data: BelajarinDataset;
  createRecord: (col: string, payload: Record<string, unknown>) => Promise<string>;
  updateRecord: (col: string, id: string, payload: Record<string, unknown>) => Promise<void>;
  deleteRecord: (col: string, id: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const PAYMENT_TYPE_LABEL: Record<PaymentType, string> = {
  monthly: 'Bulanan',
  per_session: 'Per Sesi',
  package: 'Paket Sesi',
  custom: 'Kustom',
};

const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: 'Tunai',
  bank_transfer: 'Transfer Bank',
  ewallet: 'E-Wallet',
  other: 'Lainnya',
};

const STATUS_META: Record<PaymentStatus, { label: string; tone: 'green' | 'amber' | 'rose' | 'muted' | 'blue' }> = {
  paid: { label: 'Lunas', tone: 'green' },
  partially_paid: { label: 'Dibayar Sebagian', tone: 'amber' },
  unpaid: { label: 'Belum Bayar', tone: 'blue' },
  overdue: { label: 'Terlambat', tone: 'rose' },
  cancelled: { label: 'Dibatalkan', tone: 'muted' },
};

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export const FinanceView: React.FC<Props> = ({
  data,
  createRecord,
  updateRecord,
  deleteRecord,
  onRefresh,
  notify,
}) => {
  const [tab, setTab] = useState<'overview' | 'plans' | 'bills' | 'history' | 'reminders'>('overview');
  const [studentFilter, setStudentFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('');
  const [yearFilter, setYearFilter] = useState(String(new Date().getFullYear()));
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');

  const [planModal, setPlanModal] = useState(false);
  const [billModal, setBillModal] = useState(false);
  const [payModal, setPayModal] = useState<BillingRecord | null>(null);
  const [reminderModal, setReminderModal] = useState<BillingRecord | null>(null);
  const [deleteTxTarget, setDeleteTxTarget] = useState<PaymentTransaction | null>(null);
  const [saving, setSaving] = useState(false);

  const [planForm, setPlanForm] = useState({
    studentId: '',
    paymentType: 'monthly' as PaymentType,
    feeAmount: 500000,
    billingFrequency: 'Bulanan',
    dueDay: 10,
    billingPeriodLabel: currentMonthKey(),
    notes: '',
    isActive: true,
  });

  const [billForm, setBillForm] = useState({
    studentId: '',
    billingPeriod: currentMonthKey(),
    title: '',
    dueDate: todayISO(),
    tuitionAmount: 500000,
    notes: '',
  });

  const [txForm, setTxForm] = useState({
    amount: 0,
    paymentDate: todayISO(),
    method: 'bank_transfer' as PaymentMethod,
    reference: '',
    receiptUrl: '',
    receiptName: '',
    description: '',
    internalNotes: '',
  });

  const [reminderMsg, setReminderMsg] = useState('');

  const thisMonth = currentMonthKey();
  const thisYear = String(new Date().getFullYear());

  // Recompute live effective billing status based on actual transactions
  const enrichedBills = useMemo(() => {
    return data.billingRecords.map((b) => {
      const paid = data.paymentTransactions
        .filter((tx) => tx.billingId === b.id)
        .reduce((sum, tx) => sum + (tx.amount || 0), 0);
      const calc = computeBillingStatus(
        b.tuitionAmount,
        paid,
        b.dueDate,
        b.status === 'cancelled',
      );
      return {
        ...b,
        paidAmount: paid,
        remainingBalance: calc.remainingBalance,
        status: calc.status,
      };
    });
  }, [data.billingRecords, data.paymentTransactions]);

  const metrics = useMemo(() => {
    const totalIncome = data.paymentTransactions.reduce((s, tx) => s + (tx.amount || 0), 0);
    const monthIncome = data.paymentTransactions
      .filter((tx) => (tx.paymentDate || '').startsWith(thisMonth))
      .reduce((s, tx) => s + (tx.amount || 0), 0);
    const yearIncome = data.paymentTransactions
      .filter((tx) => (tx.paymentDate || '').startsWith(thisYear))
      .reduce((s, tx) => s + (tx.amount || 0), 0);
    const totalOutstanding = enrichedBills
      .filter((b) => b.status !== 'cancelled' && b.status !== 'paid')
      .reduce((s, b) => s + b.remainingBalance, 0);
    const overdueAmount = enrichedBills
      .filter((b) => b.status === 'overdue')
      .reduce((s, b) => s + b.remainingBalance, 0);

    const paidStudentIds = new Set(
      enrichedBills.filter((b) => b.status === 'paid').map((b) => b.studentId),
    );
    const unpaidStudentIds = new Set(
      enrichedBills
        .filter((b) => b.status === 'unpaid' || b.status === 'partially_paid' || b.status === 'overdue')
        .map((b) => b.studentId),
    );

    const monthlySeries = MONTHS_SHORT.map((label, idx) => {
      const key = `${yearFilter}-${String(idx + 1).padStart(2, '0')}`;
      const total = data.paymentTransactions
        .filter((tx) => (tx.paymentDate || '').startsWith(key))
        .reduce((s, tx) => s + (tx.amount || 0), 0);
      return { month: label, total };
    });

    return {
      totalIncome,
      monthIncome,
      yearIncome,
      totalOutstanding,
      overdueAmount,
      paidStudents: paidStudentIds.size,
      unpaidStudents: unpaidStudentIds.size,
      monthlySeries,
    };
  }, [data.paymentTransactions, enrichedBills, thisMonth, thisYear, yearFilter]);

  const filteredBills = useMemo(() => {
    return enrichedBills.filter((b) => {
      if (studentFilter !== 'all' && b.studentId !== studentFilter) return false;
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (monthFilter && !(b.billingPeriod || '').startsWith(monthFilter) && !(b.dueDate || '').startsWith(monthFilter)) return false;
      if (yearFilter && !(b.dueDate || '').startsWith(yearFilter) && !(b.billingPeriod || '').startsWith(yearFilter)) return false;
      return true;
    });
  }, [enrichedBills, studentFilter, statusFilter, monthFilter, yearFilter]);

  const filteredTx = useMemo(() => {
    return data.paymentTransactions.filter((tx) => {
      if (studentFilter !== 'all' && tx.studentId !== studentFilter) return false;
      if (methodFilter !== 'all' && tx.method !== methodFilter) return false;
      if (monthFilter && !(tx.paymentDate || '').startsWith(monthFilter)) return false;
      if (yearFilter && !(tx.paymentDate || '').startsWith(yearFilter)) return false;
      return true;
    });
  }, [data.paymentTransactions, studentFilter, methodFilter, monthFilter, yearFilter]);

  const syncBillingTotals = async (billingId: string, extraTxDelta = 0, nextTxIdRemoved?: string) => {
    const bill = data.billingRecords.find((b) => b.id === billingId);
    if (!bill) return;
    const txList = data.paymentTransactions.filter(
      (tx) => tx.billingId === billingId && tx.id !== nextTxIdRemoved,
    );
    const paidSum = txList.reduce((s, t) => s + (t.amount || 0), 0) + extraTxDelta;
    const calc = computeBillingStatus(
      bill.tuitionAmount,
      Math.max(0, paidSum),
      bill.dueDate,
      bill.status === 'cancelled',
    );
    await updateRecord('billing_records', billingId, {
      ...bill,
      paidAmount: Math.max(0, paidSum),
      remainingBalance: calc.remainingBalance,
      status: calc.status,
    });
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planForm.studentId) return;
    setSaving(true);
    try {
      const std = data.students.find((s) => s.id === planForm.studentId);
      await createRecord('tuition_plans', {
        ...planForm,
        studentName: std?.fullName || '',
        feeAmount: Number(planForm.feeAmount) || 0,
        dueDay: Number(planForm.dueDay) || 10,
      });
      setPlanModal(false);
      await onRefresh();
      notify('success', 'Skema biaya les siswa berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan skema SPP.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!billForm.studentId || !billForm.billingPeriod.trim()) return;
    setSaving(true);
    try {
      const std = data.students.find((s) => s.id === billForm.studentId);
      const amount = Math.max(0, Number(billForm.tuitionAmount) || 0);
      const calc = computeBillingStatus(amount, 0, billForm.dueDate, false);
      await createRecord('billing_records', {
        studentId: billForm.studentId,
        studentName: std?.fullName || '',
        planId: data.tuitionPlans.find((p) => p.studentId === billForm.studentId)?.id || '',
        billingPeriod: billForm.billingPeriod.trim(),
        title: billForm.title.trim() || `SPP ${billForm.billingPeriod}`,
        dueDate: billForm.dueDate,
        tuitionAmount: amount,
        paidAmount: 0,
        remainingBalance: calc.remainingBalance,
        status: calc.status,
        reminderCount: 0,
        lastRemindedAt: '',
        notes: billForm.notes,
      });
      setBillModal(false);
      await onRefresh();
      notify('success', 'Tagihan SPP berhasil dibuat.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal membuat tagihan.');
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModal || Number(txForm.amount) <= 0) {
      notify('error', 'Jumlah pembayaran harus lebih besar dari Rp0.');
      return;
    }
    setSaving(true);
    try {
      const amt = Math.round(Number(txForm.amount));
      await createRecord('payment_transactions', {
        billingId: payModal.id,
        studentId: payModal.studentId,
        studentName: payModal.studentName || '',
        billingPeriod: payModal.billingPeriod,
        amount: amt,
        paymentDate: txForm.paymentDate,
        method: txForm.method,
        reference: txForm.reference,
        receiptUrl: txForm.receiptUrl,
        receiptName: txForm.receiptName,
        description: txForm.description || `Pembayaran ${payModal.title || payModal.billingPeriod}`,
        internalNotes: txForm.internalNotes,
      });
      await syncBillingTotals(payModal.id, amt);
      setPayModal(null);
      await onRefresh();
      notify('success', `Pembayaran ${formatIDR(amt)} tercatat dan saldo tagihan diperbarui.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mencatat pembayaran.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTransaction = async () => {
    if (!deleteTxTarget) return;
    setSaving(true);
    try {
      await deleteRecord('payment_transactions', deleteTxTarget.id);
      await syncBillingTotals(deleteTxTarget.billingId, 0, deleteTxTarget.id);
      setDeleteTxTarget(null);
      await onRefresh();
      notify('info', 'Transaksi dihapus dan sisa tagihan dihitung ulang.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menghapus transaksi.');
    } finally {
      setSaving(false);
    }
  };

  const openReminder = (bill: BillingRecord) => {
    const std = data.students.find((s) => s.id === bill.studentId);
    const template =
      data.settings?.whatsappTemplate ||
      'Halo {parentName}, ini pengingat lembut dari Belajarin mengenai biaya les {studentName} periode {period} sebesar {remainingBalance} (jatuh tempo {dueDate}). Terima kasih banyak.';
    const filled = template
      .replace('{parentName}', std?.parentName || 'Bapak/Ibu')
      .replace('{studentName}', bill.studentName || 'putra/putri Bapak/Ibu')
      .replace('{period}', bill.billingPeriod)
      .replace('{remainingBalance}', formatIDR(bill.remainingBalance))
      .replace('{dueDate}', formatDateID(bill.dueDate));
    setReminderMsg(filled);
    setReminderModal(bill);
  };

  const markReminded = async (channel: 'whatsapp_link' | 'manual') => {
    if (!reminderModal) return;
    try {
      await createRecord('payment_reminders', {
        billingId: reminderModal.id,
        studentId: reminderModal.studentId,
        studentName: reminderModal.studentName || '',
        billingPeriod: reminderModal.billingPeriod,
        message: reminderMsg,
        channel,
      });
      await updateRecord('billing_records', reminderModal.id, {
        ...data.billingRecords.find((b) => b.id === reminderModal.id),
        reminderCount: (reminderModal.reminderCount || 0) + 1,
        lastRemindedAt: todayISO(),
      });
      setReminderModal(null);
      await onRefresh();
      notify('success', 'Pengingat pembayaran tercatat di riwayat.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan pengingat.');
    }
  };

  const exportFinancialCSV = () => {
    downloadCSV(
      `belajarin-keuangan-${yearFilter}.csv`,
      ['Periode', 'Siswa', 'Tagihan', 'Jatuh Tempo', 'Biaya (IDR)', 'Dibayar (IDR)', 'Sisa (IDR)', 'Status'],
      filteredBills.map((b) => [
        b.billingPeriod,
        b.studentName || '-',
        b.title || '-',
        b.dueDate,
        b.tuitionAmount,
        b.paidAmount,
        b.remainingBalance,
        STATUS_META[b.status].label,
      ]),
    );
    notify('success', 'Laporan CSV berhasil diunduh.');
  };

  const unpaidBills = enrichedBills.filter(
    (b) => b.status === 'unpaid' || b.status === 'partially_paid' || b.status === 'overdue',
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Keuangan & Pembayaran SPP"
        subtitle="Akses khusus tutor untuk mengelola skema biaya, tagihan, transaksi parsial/lunas, pengingat WhatsApp, dan laporan keuangan."
        action={
          <div className="no-print flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={exportFinancialCSV}>
              <Download className="h-3.5 w-3.5" />
              Ekspor CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Cetak
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setBillForm({
                  studentId: data.students[0]?.id || '',
                  billingPeriod: currentMonthKey(),
                  title: '',
                  dueDate: todayISO(),
                  tuitionAmount:
                    data.tuitionPlans.find((p) => p.studentId === data.students[0]?.id)?.feeAmount ||
                    500000,
                  notes: '',
                });
                setBillModal(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Buat Tagihan
            </Button>
          </div>
        }
      />

      {/* Tabs */}
      <div className="no-print flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F2ECE6] w-fit">
        {(
          [
            ['overview', 'Ringkasan'],
            ['plans', 'Skema SPP'],
            ['bills', 'Tagihan'],
            ['history', 'Riwayat Transaksi'],
            ['reminders', `Pengingat (${unpaidBills.length})`],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setTab(val)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              tab === val ? 'bg-white text-[#322938] shadow-xs' : 'text-[#6C5F73]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Shared KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <p className="text-xs text-[#6C5F73]">Total Pemasukan</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[#322938] tabular-nums">
            {formatIDR(metrics.totalIncome)}
          </p>
          <p className="text-[11px] text-[#6C5F73]">Tahunan {thisYear}: {formatIDR(metrics.yearIncome)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#6C5F73]">Bulan Ini</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[#21704B] tabular-nums">
            {formatIDR(metrics.monthIncome)}
          </p>
          <p className="text-[11px] text-[#6C5F73]">{thisMonth}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#6C5F73]">Sisa Belum Lunas</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[#9A630C] tabular-nums">
            {formatIDR(metrics.totalOutstanding)}
          </p>
          <p className="text-[11px] text-[#6C5F73]">
            Terlambat: {formatIDR(metrics.overdueAmount)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#6C5F73]">Status Siswa</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[#322938] tabular-nums">
            {metrics.paidStudents} / {metrics.unpaidStudents}
          </p>
          <p className="text-[11px] text-[#6C5F73]">Lunas / Belum lunas</p>
        </Card>
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-[#322938]">
                Grafik Pemasukan Bulanan ({yearFilter})
              </h2>
              <select
                className="rounded-lg border border-[#E2D8D0] px-2.5 py-1 text-xs"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
              >
                {[2025, 2026, 2027, 2028].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.monthlySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E2" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6C5F73' }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} tick={{ fontSize: 11, fill: '#6C5F73' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: unknown) => [formatIDR(Number(v)), 'Pemasukan']}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #EAE1DA', fontSize: '12px' }}
                  />
                  <Bar dataKey="total" fill="#766181" radius={[8, 8, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="lg:col-span-5 p-6">
            <h2 className="font-display text-lg font-semibold text-[#322938] mb-4">
              Transaksi Terbaru
            </h2>
            {data.paymentTransactions.length === 0 ? (
              <p className="text-sm text-[#6C5F73] py-6 text-center">Belum ada transaksi tercatat.</p>
            ) : (
              <div className="divide-y divide-[#F2EBE5]">
                {data.paymentTransactions.slice(0, 6).map((tx) => (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#322938] truncate">
                        {tx.studentName || '-'}
                      </p>
                      <p className="text-xs text-[#6C5F73] truncate">
                        {formatDateID(tx.paymentDate)} · {METHOD_LABEL[tx.method]}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#21704B] tabular-nums shrink-0">
                      +{formatIDR(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Tuition Plans Tab */}
      {tab === 'plans' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() => {
                setPlanForm({
                  studentId: data.students[0]?.id || '',
                  paymentType: 'monthly',
                  feeAmount: 500000,
                  billingFrequency: 'Bulanan',
                  dueDay: 10,
                  billingPeriodLabel: currentMonthKey(),
                  notes: '',
                  isActive: true,
                });
                setPlanModal(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Atur Skema Siswa
            </Button>
          </div>
          {data.tuitionPlans.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-6 w-6" />}
              title="Belum ada skema biaya les"
              description="Konfigurasi skema berbeda untuk tiap siswa: bulanan, per sesi, paket, atau kustom."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {data.tuitionPlans.map((p) => (
                <Card key={p.id} className="p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[#322938]">
                        {p.studentName || 'Siswa'}
                      </h3>
                      <p className="text-xs text-[#766181] font-medium">
                        {PAYMENT_TYPE_LABEL[p.paymentType]} · {p.billingFrequency || '-'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteRecord('tuition_plans', p.id);
                        await onRefresh();
                      }}
                      className="p-1.5 text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="font-display text-2xl font-semibold text-[#322938] tabular-nums">
                    {formatIDR(p.feeAmount)}
                  </p>
                  <p className="text-xs text-[#6C5F73]">
                    Jatuh tempo tgl {p.dueDay || 10} · {p.notes || 'Tidak ada catatan'}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bills Tab */}
      {tab === 'bills' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <select className={`${selectCls} w-auto`} value={studentFilter} onChange={(e) => setStudentFilter(e.target.value)}>
              <option value="all">Semua Siswa</option>
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </select>
            <select className={`${selectCls} w-auto`} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | PaymentStatus)}>
              <option value="all">Semua Status</option>
              {Object.entries(STATUS_META).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
            <input type="month" className={`${inputCls} w-auto`} value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} />
          </div>

          {filteredBills.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-6 w-6" />}
              title="Tidak ada tagihan sesuai filter"
              description="Buat tagihan baru atau ubah filter pencarian."
            />
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#EAE1DA] bg-[#FCF9F6] text-left text-xs text-[#6C5F73]">
                      <th className="py-3 px-4 font-medium">Siswa / Tagihan</th>
                      <th className="py-3 px-4 font-medium">Jatuh Tempo</th>
                      <th className="py-3 px-4 text-right font-medium">Biaya</th>
                      <th className="py-3 px-4 text-right font-medium">Dibayar</th>
                      <th className="py-3 px-4 text-right font-medium">Sisa</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="no-print py-3 px-4 text-right font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2EBE5]">
                    {filteredBills.map((b) => {
                      const meta = STATUS_META[b.status];
                      return (
                        <tr key={b.id} className="hover:bg-[#FCF9F6]">
                          <td className="py-3 px-4">
                            <p className="font-medium text-[#322938]">{b.studentName || '-'}</p>
                            <p className="text-xs text-[#6C5F73]">{b.title || b.billingPeriod}</p>
                          </td>
                          <td className="py-3 px-4 text-xs tabular-nums text-[#6C5F73]">
                            {formatDateID(b.dueDate)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#322938]">
                            {formatIDR(b.tuitionAmount)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#21704B]">
                            {formatIDR(b.paidAmount)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums text-[#4E3E57]">
                            {formatIDR(b.remainingBalance)}
                          </td>
                          <td className="py-3 px-4">
                            <StatusLabel label={meta.label} tone={meta.tone} />
                          </td>
                          <td className="no-print py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {b.remainingBalance > 0 && b.status !== 'cancelled' && (
                                <>
                                  <Button
                                    variant="soft"
                                    size="sm"
                                    onClick={() => {
                                      setTxForm({
                                        amount: b.remainingBalance,
                                        paymentDate: todayISO(),
                                        method: 'bank_transfer',
                                        reference: '',
                                        receiptUrl: '',
                                        receiptName: '',
                                        description: '',
                                        internalNotes: '',
                                      });
                                      setPayModal(b);
                                    }}
                                  >
                                    Bayar
                                  </Button>
                                  <button
                                    type="button"
                                    onClick={() => openReminder(b)}
                                    className="p-1.5 rounded-lg text-[#766181] hover:bg-[#EFEAF7] cursor-pointer"
                                    title="Pengingat WhatsApp"
                                  >
                                    <Bell className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteRecord('billing_records', b.id);
                                  await onRefresh();
                                  notify('info', 'Tagihan dihapus.');
                                }}
                                className="p-1.5 text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Transaction History Tab */}
      {tab === 'history' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <select className={`${selectCls} w-auto`} value={studentFilter} onChange={(e) => setStudentFilter(e.target.value)}>
              <option value="all">Semua Siswa</option>
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </select>
            <select className={`${selectCls} w-auto`} value={methodFilter} onChange={(e) => setMethodFilter(e.target.value as 'all' | PaymentMethod)}>
              <option value="all">Semua Metode</option>
              {Object.entries(METHOD_LABEL).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <input type="month" className={`${inputCls} w-auto`} value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} />
          </div>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#EAE1DA] bg-[#FCF9F6] text-left text-xs text-[#6C5F73]">
                    <th className="py-3 px-4 font-medium">Tanggal</th>
                    <th className="py-3 px-4 font-medium">Siswa</th>
                    <th className="py-3 px-4 font-medium">Keterangan</th>
                    <th className="py-3 px-4 font-medium">Metode</th>
                    <th className="py-3 px-4 text-right font-medium">Nominal</th>
                    <th className="no-print py-3 px-4 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EBE5]">
                  {filteredTx.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-[#6C5F73]">
                        Tidak ada transaksi ditemukan.
                      </td>
                    </tr>
                  ) : (
                    filteredTx.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-3 px-4 text-xs tabular-nums text-[#6C5F73]">
                          {formatDateID(tx.paymentDate)}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#322938]">{tx.studentName || '-'}</td>
                        <td className="py-3 px-4 text-xs text-[#5E5166]">
                          <p>{tx.description || tx.billingPeriod || '-'}</p>
                          {tx.reference && <p className="font-mono text-[11px] text-[#6C5F73]">Ref: {tx.reference}</p>}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#6C5F73]">{METHOD_LABEL[tx.method]}</td>
                        <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#21704B] tabular-nums">
                          {formatIDR(tx.amount)}
                        </td>
                        <td className="no-print py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setDeleteTxTarget(tx)}
                            className="p-1.5 text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                            title="Hapus transaksi"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Reminders Tab */}
      {tab === 'reminders' && (
        <div className="space-y-4">
          {unpaidBills.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-6 w-6" />}
              title="Semua tagihan telah lunas"
              description="Tidak ada tagihan jatuh tempo atau belum lunas yang membutuhkan pengingat."
            />
          ) : (
            <div className="space-y-3">
              {unpaidBills.map((b) => (
                <Card key={b.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <StatusLabel label={STATUS_META[b.status].label} tone={STATUS_META[b.status].tone} />
                      <span className="text-[#6C5F73]">· Jatuh tempo {formatDateID(b.dueDate)}</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#322938] mt-0.5">
                      {b.studentName} — {b.title || b.billingPeriod}
                    </h3>
                    <p className="text-xs text-[#6C5F73] tabular-nums">
                      Sisa tagihan: <strong className="text-[#322938]">{formatIDR(b.remainingBalance)}</strong> · Diingatkan {b.reminderCount || 0}x
                    </p>
                  </div>
                  <Button variant="soft" size="sm" onClick={() => openReminder(b)}>
                    <Bell className="h-3.5 w-3.5" />
                    Siapkan Pengingat
                  </Button>
                </Card>
              ))}
            </div>
          )}

          {data.paymentReminders.length > 0 && (
            <Card className="p-5">
              <h3 className="font-display text-base font-semibold text-[#322938] mb-3">
                Riwayat Pengingat Tercatat
              </h3>
              <div className="divide-y divide-[#F2EBE5] text-xs space-y-2">
                {data.paymentReminders.slice(0, 10).map((r) => (
                  <div key={r.id} className="pt-2">
                    <p className="font-medium text-[#322938]">
                      {r.studentName} · {r.billingPeriod} ({r.channel === 'whatsapp_link' ? 'WhatsApp' : 'Manual'})
                    </p>
                    <p className="text-[#6C5F73] line-clamp-2">{r.message}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Modals */}
      <Modal open={planModal} onClose={() => setPlanModal(false)} title="Atur Skema SPP Siswa">
        <form onSubmit={handleSavePlan} className="space-y-4">
          <Field label="Siswa" required>
            <select className={selectCls} value={planForm.studentId} onChange={(e) => setPlanForm({ ...planForm, studentId: e.target.value })} required>
              <option value="">Pilih siswa...</option>
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Model Pembayaran">
              <select className={selectCls} value={planForm.paymentType} onChange={(e) => setPlanForm({ ...planForm, paymentType: e.target.value as PaymentType })}>
                <option value="monthly">Bulanan</option>
                <option value="per_session">Per Sesi</option>
                <option value="package">Paket</option>
                <option value="custom">Kustom</option>
              </select>
            </Field>
            <Field label="Nominal (IDR)" required>
              <input type="number" min={0} className={inputCls} value={planForm.feeAmount} onChange={(e) => setPlanForm({ ...planForm, feeAmount: Number(e.target.value) })} required />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Frekuensi">
              <input className={inputCls} value={planForm.billingFrequency} onChange={(e) => setPlanForm({ ...planForm, billingFrequency: e.target.value })} />
            </Field>
            <Field label="Tanggal Jatuh Tempo">
              <input type="number" min={1} max={31} className={inputCls} value={planForm.dueDay} onChange={(e) => setPlanForm({ ...planForm, dueDay: Number(e.target.value) })} />
            </Field>
          </div>
          <Field label="Catatan">
            <textarea className={inputCls} rows={2} value={planForm.notes} onChange={(e) => setPlanForm({ ...planForm, notes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPlanModal(false)}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Skema'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={billModal} onClose={() => setBillModal(false)} title="Buat Tagihan SPP Baru">
        <form onSubmit={handleSaveBill} className="space-y-4">
          <Field label="Siswa" required>
            <select
              className={selectCls}
              value={billForm.studentId}
              onChange={(e) => {
                const plan = data.tuitionPlans.find((p) => p.studentId === e.target.value);
                setBillForm({
                  ...billForm,
                  studentId: e.target.value,
                  tuitionAmount: plan?.feeAmount ?? billForm.tuitionAmount,
                });
              }}
              required
            >
              <option value="">Pilih siswa...</option>
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Periode Tagihan" required>
              <input className={inputCls} value={billForm.billingPeriod} onChange={(e) => setBillForm({ ...billForm, billingPeriod: e.target.value })} placeholder="2027-01" required />
            </Field>
            <Field label="Jatuh Tempo" required>
              <input type="date" className={inputCls} value={billForm.dueDate} onChange={(e) => setBillForm({ ...billForm, dueDate: e.target.value })} required />
            </Field>
          </div>
          <Field label="Judul Tagihan">
            <input className={inputCls} value={billForm.title} onChange={(e) => setBillForm({ ...billForm, title: e.target.value })} placeholder="Contoh: SPP Bulanan Januari 2027" />
          </Field>
          <Field label="Total Biaya (IDR)" required>
            <input type="number" min={0} className={inputCls} value={billForm.tuitionAmount} onChange={(e) => setBillForm({ ...billForm, tuitionAmount: Number(e.target.value) })} required />
          </Field>
          <Field label="Catatan">
            <textarea className={inputCls} rows={2} value={billForm.notes} onChange={(e) => setBillForm({ ...billForm, notes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setBillModal(false)}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Buat Tagihan'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(payModal)}
        onClose={() => setPayModal(null)}
        title={`Catat Pembayaran: ${payModal?.studentName || ''}`}
        subtitle={payModal ? `Sisa tagihan: ${formatIDR(payModal.remainingBalance)}` : ''}
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Nominal Pembayaran (IDR)" required>
              <input type="number" min={1} className={inputCls} value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: Number(e.target.value) })} required />
            </Field>
            <Field label="Tanggal Bayar" required>
              <input type="date" className={inputCls} value={txForm.paymentDate} onChange={(e) => setTxForm({ ...txForm, paymentDate: e.target.value })} required />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Metode Pembayaran">
              <select className={selectCls} value={txForm.method} onChange={(e) => setTxForm({ ...txForm, method: e.target.value as PaymentMethod })}>
                <option value="bank_transfer">Transfer Bank</option>
                <option value="ewallet">E-Wallet</option>
                <option value="cash">Tunai</option>
                <option value="other">Lainnya</option>
              </select>
            </Field>
            <Field label="Nomor Referensi">
              <input className={inputCls} value={txForm.reference} onChange={(e) => setTxForm({ ...txForm, reference: e.target.value })} placeholder="TRF-..." />
            </Field>
          </div>
          <Field label="Tautan Bukti Transfer (opsional)">
            <input className={inputCls} value={txForm.receiptUrl} onChange={(e) => setTxForm({ ...txForm, receiptUrl: e.target.value })} placeholder="https://..." />
          </Field>
          <Field label="Keterangan">
            <input className={inputCls} value={txForm.description} onChange={(e) => setTxForm({ ...txForm, description: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPayModal(null)}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Pembayaran'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(reminderModal)} onClose={() => setReminderModal(null)} title="Pengingat Pembayaran SPP">
        {reminderModal && (() => {
          const std = data.students.find((s) => s.id === reminderModal.studentId);
          const waPhone = sanitizePhoneForWhatsApp(std?.parentPhone);
          const waHref = waPhone
            ? `https://wa.me/${waPhone}?text=${encodeURIComponent(reminderMsg)}`
            : '';
          return (
            <div className="space-y-4">
              <p className="text-xs text-[#6C5F73]">
                Pesan tidak dikirim otomatis. Anda dapat menyalin, menandai sudah diingatkan, atau membuka WhatsApp secara manual.
              </p>
              <Field label="Pesan Pengingat">
                <textarea className={inputCls} rows={4} value={reminderMsg} onChange={(e) => setReminderMsg(e.target.value)} />
              </Field>
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={() => markReminded('manual')}>
                  Tandai Sudah Diingatkan
                </Button>
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => markReminded('whatsapp_link')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#21704B] px-4 py-2 text-sm font-medium text-white hover:bg-[#19563A]"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Buka WhatsApp
                  </a>
                )}
              </div>
            </div>
          );
        })()}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTxTarget)}
        title="Hapus Transaksi Pembayaran"
        message={`Hapus transaksi ${deleteTxTarget ? formatIDR(deleteTxTarget.amount) : ''} milik ${deleteTxTarget?.studentName || ''}? Sisa tagihan akan dihitung ulang otomatis.`}
        onConfirm={handleDeleteTransaction}
        onCancel={() => setDeleteTxTarget(null)}
        loading={saving}
      />
    </div>
  );
};
