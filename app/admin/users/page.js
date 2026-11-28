'use client';

import { TableRegion } from '@/app/components/ui/table-region';
import FacilityPicker from '@/app/components/FacilityPicker';
import { matchFacilityId } from '@/app/lib/staff-facilities';
import { useEffect, useMemo, useState } from 'react';
import { KeyRound, Pencil, Plus, RefreshCw, Save, Search, Shield, Trash2, UserPlus2, X } from 'lucide-react';

import { apiFetch } from '@/app/lib/client-api';
import AdminPageHeader from '@/app/components/AdminPageHeader';

const MODULE_LABELS = {
  map: 'แผนที่ AED',
  dashboard: 'แดชบอร์ด',
  my_reports: 'แจ้งรายงาน AED',
  manage_dental: 'จัดการทันตกรรม',
  manage_health_stations: 'จัดการ สถานีสุขภาพ',
  manage_aed: 'จัดการ AED',
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [moduleKeys, setModuleKeys] = useState([]);
  const [registrationRequests, setRegistrationRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingUserId, setSavingUserId] = useState(null);
  const [submittingUser, setSubmittingUser] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState(null);
  const [approvingRequestId, setApprovingRequestId] = useState(null);
  const [rejectingRequestId, setRejectingRequestId] = useState(null);
  const [resettingUserId, setResettingUserId] = useState(null);
  const [editingUserId, setEditingUserId] = useState(null);
  const [search, setSearch] = useState('');
  const [facilities, setFacilities] = useState([]);
  const [approval, setApproval] = useState(null);
  const [facilityFilter, setFacilityFilter] = useState('all');
  const [permissionFilter, setPermissionFilter] = useState('all');
  const [userFormOpen, setUserFormOpen] = useState(false);
  const [deleteDialogUser, setDeleteDialogUser] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({
    username: '',
    full_name: '',
    password: '',
    role: 'user',
  });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/api/admin/users`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'โหลดข้อมูลผู้ใช้งานไม่สำเร็จ');

      setUsers(data.users || []);
      setFacilities(data.facilities || []);
      setModuleKeys(data.moduleKeys || []);
    } catch (e) {
      setError(e.message || 'เกิดข้อผิดพลาด');
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const loadRegistrationRequests = async () => {
    try {
      const res = await apiFetch(`/api/admin/registration-requests?status=pending`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'โหลดคำขอลงทะเบียนไม่สำเร็จ');
      setRegistrationRequests(data.requests || []);
    } catch (e) {
      setError(e.message || 'เกิดข้อผิดพลาด');
    }
  };

  useEffect(() => {
    loadRegistrationRequests();
  }, []);

  const userCount = useMemo(() => users.length, [users]);
  const facilityOptions = [...new Map([...users.filter((u) => u.facility_id)
    .map((u) => ({ id: u.facility_id, name: u.facility_name || '—' })), ...facilities].map((f) => [f.id, f])).values()];

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const fullName = String(u.full_name || '').toLowerCase();
      const username = String(u.username || '').toLowerCase();
      const matchesSearch = !q || fullName.includes(q) || username.includes(q);
      const matchesFacility = facilityFilter === 'all'
        || (facilityFilter === 'none' ? !u.facility_id : String(u.facility_id) === facilityFilter);

      let matchesPermission = true;
      if (permissionFilter === 'role:admin') {
        matchesPermission = u.role === 'admin';
      } else if (permissionFilter === 'role:user') {
        matchesPermission = u.role !== 'admin';
      } else if (permissionFilter === 'module:none') {
        matchesPermission = u.role !== 'admin' && moduleKeys.every((key) => !u.module_permissions?.[key]);
      } else if (permissionFilter.startsWith('module:')) {
        const moduleKey = permissionFilter.replace('module:', '');
        matchesPermission = Boolean(u.module_permissions?.[moduleKey]);
      }

      return matchesSearch && matchesFacility && matchesPermission;
    });
  }, [facilityFilter, moduleKeys, permissionFilter, users, search]);

  const resetFilters = () => {
    setSearch('');
    setFacilityFilter('all');
    setPermissionFilter('all');
  };

  const resetForm = () => {
    setEditingUserId(null);
    setForm({ username: '', full_name: '', password: '', role: 'user' });
  };

  const openAddForm = () => {
    resetForm();
    setError('');
    setNotice('');
    setUserFormOpen(true);
  };

  const openEditForm = (user) => {
    setError('');
    setNotice('');
    setEditingUserId(user.id);
    setForm({
      username: user.username || '',
      full_name: user.full_name || '',
      password: '',
      role: user.role === 'admin' ? 'admin' : 'user',
      facility_id: user.facility_id,
    });
    setUserFormOpen(true);
  };

  const closeUserForm = () => {
    if (submittingUser) return;
    setUserFormOpen(false);
    resetForm();
  };

  const submitUserForm = async () => {
    setSubmittingUser(true);
    setError('');
    setNotice('');

    try {
      const endpoint = editingUserId
        ? `/api/admin/users/${editingUserId}`
        : '/api/admin/users';
      const method = editingUserId ? 'PUT' : 'POST';

      const payload = {
        username: form.username,
        full_name: form.full_name,
        role: form.role,
        facility_id: form.facility_id ?? null,
      };

      if (!editingUserId || form.password) {
        payload.password = form.password;
      }

      const res = await apiFetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'บันทึกข้อมูลผู้ใช้งานไม่สำเร็จ');

      await load();
      setNotice(editingUserId ? 'แก้ไขผู้ใช้งานเรียบร้อยแล้ว' : 'เพิ่มผู้ใช้งานเรียบร้อยแล้ว');
      setUserFormOpen(false);
      resetForm();
    } catch (e) {
      setError(e.message || 'เกิดข้อผิดพลาด');
    }

    setSubmittingUser(false);
  };

  const deleteUser = async (user) => {
    setDeleteDialogUser(user);
  };

  const confirmDeleteUser = async () => {
    if (!deleteDialogUser) return;
    setDeletingUserId(deleteDialogUser.id);
    setError('');
    setNotice('');

    try {
      const res = await apiFetch(`/api/admin/users/${deleteDialogUser.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ลบผู้ใช้งานไม่สำเร็จ');

      await load();
      setNotice(`ลบผู้ใช้งาน ${deleteDialogUser.username} แล้ว`);
      if (editingUserId === deleteDialogUser.id) {
        setUserFormOpen(false);
        resetForm();
      }
      setDeleteDialogUser(null);
    } catch (e) {
      setError(e.message || 'เกิดข้อผิดพลาด');
    }

    setDeletingUserId(null);
  };

  const resetPassword = async (user) => {
    setResettingUserId(user.id);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset_password' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'รีเซ็ตรหัสผ่านไม่สำเร็จ');
      setNotice(`รีเซ็ตรหัสผ่าน ${user.username} สำเร็จ (รหัสชั่วคราว: ${data.temporaryPassword})`);
    } catch (e) {
      setError(e.message || 'เกิดข้อผิดพลาด');
    }
    setResettingUserId(null);
  };

  const approveRequest = async (requestId, facilityId) => {
    setApprovingRequestId(requestId);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch(`/api/admin/registration-requests/${requestId}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ facility_id: facilityId }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'อนุมัติคำขอไม่สำเร็จ');
      setApproval(null);
      await Promise.all([load(), loadRegistrationRequests()]);
      setNotice(
        data.approvalEmail?.sent
          ? 'อนุมัติคำขอลงทะเบียนและส่งอีเมลแจ้งผลเรียบร้อยแล้ว'
          : 'อนุมัติคำขอลงทะเบียนเรียบร้อยแล้ว แต่ยังไม่ได้ส่งอีเมลแจ้งผล',
      );
    } catch (e) {
      setError(e.message || 'เกิดข้อผิดพลาด');
    }
    setApprovingRequestId(null);
  };

  const rejectRequest = async (requestId) => {
    setRejectingRequestId(requestId);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch(`/api/admin/registration-requests/${requestId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: 'ไม่ผ่านการพิจารณา' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ปฏิเสธคำขอไม่สำเร็จ');
      await loadRegistrationRequests();
      setNotice('ปฏิเสธคำขอลงทะเบียนเรียบร้อยแล้ว');
    } catch (e) {
      setError(e.message || 'เกิดข้อผิดพลาด');
    }
    setRejectingRequestId(null);
  };

  const togglePermission = (userId, moduleKey) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        if (u.role === 'admin') return u;

        return {
          ...u,
          module_permissions: {
            ...u.module_permissions,
            [moduleKey]: !u.module_permissions?.[moduleKey],
          },
        };
      }),
    );
  };

  const saveUserPermissions = async (user) => {
    setSavingUserId(user.id);
    setNotice('');
    setError('');
    try {
      const res = await apiFetch(`/api/admin/users/${user.id}/modules`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modules: user.module_permissions || {} }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'บันทึกสิทธิ์ไม่สำเร็จ');

      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, module_permissions: data.modulePermissions } : u)),
      );
      setNotice(`บันทึกสิทธิ์ของ ${user.full_name || user.username} แล้ว`);
    } catch (e) {
      setError(e.message || 'เกิดข้อผิดพลาด');
    }
    setSavingUserId(null);
  };

  useEffect(() => {
    if (!userFormOpen && !deleteDialogUser) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (deleteDialogUser) {
        if (deletingUserId !== deleteDialogUser.id) setDeleteDialogUser(null);
        return;
      }
      closeUserForm();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const inputClass = 'min-h-10 rounded-xl border border-border bg-card px-3 text-sm text-brand focus:border-brand-2 focus:outline-none focus:ring-2 focus:ring-brand-2/20';
  const thClass = 'whitespace-nowrap bg-background px-3 py-2.5 text-left text-xs font-medium text-muted-foreground';
  const iconButtonClass = 'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-background disabled:cursor-not-allowed disabled:opacity-50';
  const sourceLabel = (source) => (source === 'line' ? 'LINE' : source === 'thaid' ? 'ThaiD' : 'ฟอร์ม');

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={Shield}
        title="จัดการสิทธิ์โมดูลรายบุคคล"
        description="กำหนดสิทธิ์เจ้าหน้าที่ให้เข้าจัดการโมดูลทันตกรรม, สถานีสุขภาพ และ AED"
        actions={(
          <>
            <div className="rounded-xl border border-border bg-card px-3 py-2 text-sm text-muted-foreground">
              ผู้ใช้งานทั้งหมด <span className="font-semibold tabular-nums text-brand">{userCount}</span>
            </div>
            <button
              type="button"
              onClick={async () => {
                await Promise.all([load(), loadRegistrationRequests()]);
              }}
              title="โหลดข้อมูลใหม่"
              aria-label="โหลดข้อมูลใหม่"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:bg-background"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              เพิ่มผู้ใช้
            </button>
          </>
        )}
      />

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      <section className="rounded-xl border border-border bg-card" aria-labelledby="registration-requests-title">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <UserPlus2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <h2 id="registration-requests-title" className="text-base font-semibold text-brand">คำขอลงทะเบียนรออนุมัติ</h2>
          <span
            className={`rounded-full px-2 text-xs tabular-nums ${
              registrationRequests.length > 0 ? 'bg-red-100 font-semibold text-red-700' : 'bg-muted text-foreground'
            }`}
          >
            {registrationRequests.length}
          </span>
        </div>

        {registrationRequests.length === 0 ? (
          <p className="px-4 py-4 text-sm text-muted-foreground">ไม่มีคำขอรออนุมัติ</p>
        ) : (
          <ul className="divide-y divide-border">
            {registrationRequests.map((requestItem) => (
              <li key={requestItem.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-brand">
                    {requestItem.full_name} <span className="font-normal text-muted-foreground">({requestItem.username})</span>
                  </p>
                  <p className="mt-0.5 break-words text-xs leading-5 text-muted-foreground">
                    ที่มา: {sourceLabel(requestItem.source)}
                    {requestItem.facility_name ? ` • หน่วยงาน: ${requestItem.facility_name}` : ''}
                    {requestItem.position_name ? ` • ตำแหน่ง: ${requestItem.position_name}` : ''}
                    {requestItem.email ? ` • อีเมล: ${requestItem.email}` : ''}
                    {requestItem.phone ? ` • โทร: ${requestItem.phone}` : ''}
                  </p>
                </div>
                <div className="flex flex-none items-center gap-2">
                  <button
                    type="button"
                    onClick={() => rejectRequest(requestItem.id)}
                    disabled={rejectingRequestId === requestItem.id}
                    className="inline-flex min-h-10 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                  >
                    {rejectingRequestId === requestItem.id ? 'กำลังปฏิเสธ...' : 'ปฏิเสธ'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setError(''); setApproval({ request: requestItem, facilityId: matchFacilityId(requestItem.facility_name, facilities) }); }}
                    disabled={approvingRequestId === requestItem.id}
                    className="inline-flex min-h-10 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand disabled:opacity-50"
                  >
                    {approvingRequestId === requestItem.id ? 'กำลังอนุมัติ...' : 'อนุมัติ'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="users-table-title">
        <h2 id="users-table-title" className="sr-only">รายชื่อผู้ใช้งาน</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อหรือ username"
              aria-label="ค้นหาชื่อหรือ username"
              className={`${inputClass} w-full pl-9`}
            />
          </div>
          <select
            value={facilityFilter}
            onChange={(e) => setFacilityFilter(e.target.value)}
            aria-label="กรองหน่วยบริการ"
            className={`${inputClass} w-full min-w-0 sm:w-56`}
          >
            <option value="all">ทุกหน่วยบริการ</option>
            {facilityOptions.map((facility) => (
              <option key={facility.id} value={facility.id}>{facility.name}{facility.district_name ? ` — ${facility.district_name}` : ''}</option>
            ))}
            <option value="none">ไม่ระบุหน่วยบริการ</option>
          </select>
          <select
            value={permissionFilter}
            onChange={(e) => setPermissionFilter(e.target.value)}
            aria-label="กรองสิทธิ์"
            className={`${inputClass} w-full min-w-0 sm:w-56`}
          >
            <option value="all">ทุกสิทธิ์</option>
            <option value="role:admin">Admin</option>
            <option value="role:user">User</option>
            {moduleKeys.map((key) => (
              <option key={key} value={`module:${key}`}>มีสิทธิ์ {MODULE_LABELS[key] || key}</option>
            ))}
            <option value="module:none">ยังไม่มีสิทธิ์โมดูล</option>
          </select>
          {(search || facilityFilter !== 'all' || permissionFilter !== 'all') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-10 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-background"
            >
              ล้างตัวกรอง
            </button>
          )}
          <p className="text-sm text-muted-foreground sm:ml-auto">
            แสดง <span className="tabular-nums">{filteredUsers.length}</span> จาก <span className="tabular-nums">{users.length}</span> ผู้ใช้งาน
          </p>
        </div>

        <TableRegion label="ผู้ใช้" className="surface">
          <table className="w-full">
            <thead>
              <tr>
                <th className={thClass}>ผู้ใช้งาน</th>
                <th className={thClass}>หน่วยบริการ</th>
                <th className={thClass}>Role</th>
                {moduleKeys.map((key) => (
                  <th key={key} className={`${thClass} text-center`}>{MODULE_LABELS[key] || key}</th>
                ))}
                <th className={`${thClass} text-center`}>จัดการผู้ใช้</th>
                <th className={`${thClass} text-center`}>บันทึกสิทธิ์</th>
              </tr>
            </thead>
            <tbody>
              {loading && users.length === 0 ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <tr key={`skeleton-${index}`} className="border-t border-border">
                    <td colSpan={moduleKeys.length + 5 || 9} className="px-3 py-3">
                      <span className="block h-4 w-full animate-pulse rounded bg-muted" />
                    </td>
                  </tr>
                ))
              ) : (
                <>
                  {filteredUsers.map((user) => {
                    const isAdmin = user.role === 'admin';
                    const displayName = user.full_name || user.username;
                    return (
                      <tr key={user.id} className="border-t border-border hover:bg-background/70">
                        <td className="px-3 py-2.5 text-sm text-foreground">
                          <p className="whitespace-nowrap font-medium text-brand">{user.full_name || '-'}</p>
                          <p className="text-xs text-muted-foreground">{user.username}</p>
                        </td>
                        <td className="px-3 py-2.5 text-sm text-foreground">
                          <p className={user.facility_name ? '' : 'text-muted-foreground'}>{user.facility_name || user.registration_facility_name || '—'}</p>
                          {!user.facility_name && <span className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">ยังไม่ได้กำหนด</span>}
                          {user.position_name && (
                            <p className="max-w-56 truncate text-xs text-muted-foreground">{user.position_name}</p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-sm text-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`h-2 w-2 rounded-full ${isAdmin ? 'bg-indigo-500' : 'bg-slate-400'}`} aria-hidden="true" />
                            {user.role}
                          </span>
                        </td>
                        {moduleKeys.map((key) => {
                          const checked = Boolean(user.module_permissions?.[key]);
                          return (
                            <td key={key} className="px-3 py-1 text-center">
                              <label
                                className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${isAdmin ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-muted'}`}
                                title={isAdmin ? 'Admin มีสิทธิ์ทุกโมดูล' : MODULE_LABELS[key] || key}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={isAdmin}
                                  onChange={() => togglePermission(user.id, key)}
                                  aria-label={`${MODULE_LABELS[key] || key} ของ ${displayName}`}
                                  className="h-4 w-4 accent-sky-600 disabled:opacity-50"
                                />
                              </label>
                            </td>
                          );
                        })}
                        <td className="px-3 py-2.5 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditForm(user)}
                              title="แก้ไขผู้ใช้"
                              aria-label={`แก้ไขผู้ใช้ ${displayName}`}
                              className={iconButtonClass}
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => resetPassword(user)}
                              disabled={resettingUserId === user.id}
                              title="รีเซ็ตรหัสผ่าน"
                              aria-label={`รีเซ็ตรหัสผ่าน ${displayName}`}
                              className={iconButtonClass}
                            >
                              {resettingUserId === user.id
                                ? <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                                : <KeyRound className="h-4 w-4" aria-hidden="true" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteUser(user)}
                              disabled={deletingUserId === user.id}
                              title="ลบผู้ใช้"
                              aria-label={`ลบผู้ใช้ ${displayName}`}
                              className={`${iconButtonClass} hover:border-red-200 hover:bg-red-50 hover:text-red-700`}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => saveUserPermissions(user)}
                            disabled={savingUserId === user.id || isAdmin}
                            className="inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Save className="h-3.5 w-3.5" aria-hidden="true" />
                            {savingUserId === user.id ? 'กำลังบันทึก...' : 'บันทึก'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredUsers.length === 0 && (
                    <tr className="border-t border-border">
                      <td colSpan={moduleKeys.length + 5} className="px-4 py-12 text-center text-sm text-muted-foreground">
                        <p>ไม่พบผู้ใช้งานที่ตรงกับตัวกรอง</p>
                        {users.length > 0 && (
                          <button
                            type="button"
                            onClick={resetFilters}
                            className="mt-3 inline-flex min-h-10 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-background"
                          >
                            ล้างตัวกรอง
                          </button>
                        )}
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </TableRegion>
      </section>

      {userFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeUserForm();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-form-title"
            className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-2xl border border-border bg-card shadow-card sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
              <div>
                <h3 id="user-form-title" className="text-lg font-semibold text-brand">
                  {editingUserId ? 'แก้ไขผู้ใช้งาน' : 'เพิ่มผู้ใช้'}
                </h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {editingUserId ? 'ปรับข้อมูลบัญชีและสิทธิ์พื้นฐานของผู้ใช้งาน' : 'สร้างบัญชีผู้ใช้งานใหม่สำหรับเจ้าหน้าที่'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeUserForm}
                disabled={submittingUser}
                className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-slate-800 disabled:opacity-50"
                aria-label="ปิด"
                title="ปิด"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 overflow-y-auto px-5 py-4">
              <div className="grid gap-1.5">
                <label htmlFor="user-form-username" className="text-sm font-medium text-foreground">ชื่อผู้ใช้</label>
                <input
                  id="user-form-username"
                  type="text"
                  value={form.username}
                  onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
                  className={inputClass}
                  placeholder="username"
                  autoComplete="off"
                />
              </div>
              <div className="grid gap-1.5">
                <label htmlFor="user-form-fullname" className="text-sm font-medium text-foreground">ชื่อ-นามสกุล</label>
                <input
                  id="user-form-fullname"
                  type="text"
                  value={form.full_name}
                  onChange={(e) => setForm((prev) => ({ ...prev, full_name: e.target.value }))}
                  className={inputClass}
                  placeholder="ชื่อ-นามสกุล"
                />
              </div>
              <div className="grid gap-1.5">
                <label htmlFor="user-form-password" className="text-sm font-medium text-foreground">รหัสผ่าน</label>
                <input
                  id="user-form-password"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                  className={inputClass}
                  placeholder={editingUserId ? 'กรอกเมื่อจำเป็นต้องเปลี่ยนรหัสผ่าน' : 'อย่างน้อย 6 ตัวอักษร'}
                  autoComplete="new-password"
                />
                <p className="text-xs text-muted-foreground">
                  {editingUserId ? 'เว้นว่างไว้หากไม่ต้องการเปลี่ยนรหัสผ่าน' : 'อย่างน้อย 6 ตัวอักษร'}
                </p>
              </div>
              <div className="grid gap-1.5">
                <label htmlFor="user-form-role" className="text-sm font-medium text-foreground">สิทธิ์</label>
                <select
                  id="user-form-role"
                  value={form.role}
                  onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value }))}
                  className={inputClass}
                >
                  <option value="user">user</option>
                  <option value="admin">admin</option>
                </select>
              </div>
              <FacilityPicker id="user-form-facility" facilities={facilities} className={inputClass}
                value={form.facility_id} currentName={users.find((u) => u.id === editingUserId)?.facility_name}
                onChange={(facility_id) => setForm((prev) => ({ ...prev, facility_id }))} />
              {error && <p className="text-sm text-red-700">{error}</p>}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-4">
              <button
                type="button"
                onClick={closeUserForm}
                disabled={submittingUser}
                className="inline-flex min-h-10 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-background disabled:opacity-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={submitUserForm}
                disabled={submittingUser}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand disabled:opacity-50"
              >
                {editingUserId ? <Pencil className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                {submittingUser ? 'กำลังบันทึก...' : editingUserId ? 'บันทึกการแก้ไข' : 'เพิ่มผู้ใช้'}
              </button>
            </div>
          </div>
        </div>
      )}

      {approval && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="approval-title" className="w-full max-w-md space-y-4 rounded-2xl bg-card p-5">
            <h3 id="approval-title" className="text-lg font-semibold">อนุมัติคำขอลงทะเบียน</h3>
            <p>{approval.request.full_name} · หน่วยที่ระบุ: {approval.request.facility_name || '—'}</p>
            <FacilityPicker id="approval-facility" facilities={facilities} className={inputClass}
              value={approval.facilityId} onChange={(facilityId) => setApproval((prev) => ({ ...prev, facilityId }))} />
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-3">
              <button className={inputClass} disabled={Boolean(approvingRequestId)} onClick={() => setApproval(null)}>ยกเลิก</button>
              <button className="rounded-xl bg-brand px-4 py-2 text-white" disabled={Boolean(approvingRequestId)}
                onClick={() => approveRequest(approval.request.id, approval.facilityId)}>ยืนยันอนุมัติ</button>
            </div>
          </div>
        </div>
      )}

      {deleteDialogUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && deletingUserId !== deleteDialogUser.id) setDeleteDialogUser(null);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-user-title"
            aria-describedby="delete-user-desc"
            className="w-full max-w-md rounded-2xl border border-border bg-card shadow-card"
          >
            <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
              <h3 id="delete-user-title" className="text-lg font-semibold text-brand">ยืนยันการลบผู้ใช้งาน</h3>
              <button
                type="button"
                onClick={() => setDeleteDialogUser(null)}
                className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-slate-800"
                aria-label="ปิด"
                title="ปิด"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <p id="delete-user-desc" className="px-5 py-4 text-sm text-muted-foreground">
              ต้องการลบผู้ใช้งาน <span className="font-semibold text-brand">{deleteDialogUser.username}</span> ใช่หรือไม่
            </p>
            <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-4">
              <button
                type="button"
                onClick={() => setDeleteDialogUser(null)}
                className="inline-flex min-h-10 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-background"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={confirmDeleteUser}
                disabled={deletingUserId === deleteDialogUser.id}
                className="inline-flex min-h-10 items-center rounded-xl bg-danger-soft px-4 text-sm font-semibold text-danger hover:bg-danger/15 disabled:opacity-50"
              >
                {deletingUserId === deleteDialogUser.id ? 'กำลังลบ...' : 'ยืนยันลบ'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
