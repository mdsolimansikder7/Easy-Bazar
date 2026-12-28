"use client";

import React, { useEffect, useState } from "react";
import { Lock, Pencil, Plus, Shield, ShieldCheck, Trash2 } from "lucide-react";
import { apiFetch, formatDateTime } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { KpiCard } from "@/components/admin/KpiCard";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/kit";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const EMPTY_STAFF = {
  fullName: "",
  username: "",
  phone: "",
  email: "",
  password: "",
  role: "Staff",
  tempAccessDuration: "Unlimited",
  address: "",
  avatar: "",
  active: true,
};

const ROLE_COLORS: Record<string, string> = {
  Admin: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  Manager: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
  Staff: "bg-sky-50 text-sky-700 border-sky-200/80",
  "Demo Admin": "bg-amber-50 text-amber-700 border-amber-200/80",
};

export default function UsersRolesPage() {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === "Admin";
  const [data, setData] = useState<any>({
    users: [],
    roles: [],
    allPermissions: [],
    kpis: { staffAccounts: 0, active: 0, administrators: 0, rolesAvailable: 0 },
  });
  const [openModal, setOpenModal] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [editingStaffIsProtected, setEditingStaffIsProtected] = useState(false);
  const [editingRole, setEditingRole] = useState<any>(null);
  const [form, setForm] = useState<any>(EMPTY_STAFF);

  const load = () => apiFetch("/api/system/users").then(setData);
  useEffect(() => {
    load();
  }, []);

  const openNewStaff = () => {
    if (!isAdmin) {
      toast.error("Protected: Only Admin can add staff accounts.");
      return;
    }
    setEditingStaffId(null);
    setEditingStaffIsProtected(false);
    setForm(EMPTY_STAFF);
    setOpenModal(true);
  };

  const openEditStaff = (u: any) => {
    if (!isAdmin) {
      toast.error("Protected: Only Admin can edit staff accounts.");
      return;
    }
    setEditingStaffId(u._id);
    setEditingStaffIsProtected(u.role === "Admin" && (u.username === "demo" || data.kpis.administrators <= 1));
    setForm({
      fullName: u.fullName || "",
      username: u.username || "",
      phone: u.phone || "",
      email: u.email || "",
      password: "",
      role: u.role || "Staff",
      tempAccessDuration: u.tempAccessDuration || "Unlimited",
      address: u.address || "",
      avatar: u.avatar || "",
      active: !!u.active,
    });
    setOpenModal(true);
  };

  const saveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingStaffId) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await apiFetch(`/api/system/users/${editingStaffId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        toast.success("Staff account updated");
      } else {
        await apiFetch("/api/system/users", { method: "POST", body: JSON.stringify(form) });
        toast.success("Staff account created");
      }
      setOpenModal(false);
      load();
    } catch (err: any) {
      toast.error(err?.message || "Action blocked by Admin role protection");
    }
  };

  const saveRolePerms = async () => {
    if (!editingRole) return;
    try {
      await apiFetch(`/api/system/roles/${editingRole._id}`, {
        method: "PUT",
        body: JSON.stringify({ permissions: editingRole.permissions }),
      });
      setEditingRole(null);
      toast.success("Role permissions updated");
      load();
    } catch (err: any) {
      toast.error(err?.message || "Failed to update role permissions");
    }
  };

  return (
    <div className="space-y-5">
      {/* Role Protection Status Banner */}
      <div
        className={cn(
          "rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs",
          isAdmin
            ? "bg-emerald-50/70 border-emerald-200/80 text-emerald-800"
            : "bg-amber-50/80 border-amber-200/80 text-amber-900"
        )}
      >
        <div className="flex items-center gap-2 font-medium">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          {isAdmin ? (
            <span>
              <strong>Admin Role Protected:</strong> Primary Admin role &amp; permissions are locked against modification or deletion. Only Administrators can manage staff and roles.
            </span>
          ) : (
            <span>
              <strong>Read-Only View:</strong> Staff accounts and Roles &amp; Permissions are protected and can only be modified by an Administrator.
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/80 border border-current/15 text-[11px] font-semibold">
          <Lock className="w-3 h-3" /> {currentUser?.role || "Viewer"}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <KpiCard label="Staff Accounts" value={data.kpis.staffAccounts} />
        <KpiCard label="Active" value={data.kpis.active} tone="emerald" />
        <KpiCard label="Administrators" value={data.kpis.administrators} tone="blue" />
        <KpiCard label="Roles Available" value={data.kpis.rolesAvailable} />
      </div>

      {/* Staff Accounts */}
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold">Staff Accounts</CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">{data.users.length} accounts</p>
          </div>
          {isAdmin && (
            <Button size="sm" onClick={openNewStaff}>
              <Plus className="w-3.5 h-3.5" /> Add staff
            </Button>
          )}
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>STAFF</TableHead>
                  <TableHead>CONTACT</TableHead>
                  <TableHead>ROLE</TableHead>
                  <TableHead>STATUS</TableHead>
                  <TableHead>LAST LOGIN</TableHead>
                  <TableHead className="text-right">ACTIONS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.users.map((u: any) => {
                  const initials = (u.fullName || "ST")
                    .split(" ")
                    .map((p: string) => p[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <TableRow
                      key={u._id}
                      onClick={() => openEditStaff(u)}
                      className="cursor-pointer"
                    >
                      <TableCell className="text-xs">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-indigo-50 border border-indigo-100 overflow-hidden flex items-center justify-center shrink-0 font-bold text-indigo-700 text-xs">
                            {u.avatar ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={u.avatar}
                                alt={u.fullName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              initials
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">{u.fullName}</div>
                            <div className="text-[11px] text-slate-400">@{u.username}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-medium text-slate-800">{u.phone || "—"}</div>
                        <div className="text-[11px] text-slate-500">{u.email}</div>
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-lg text-[11px] font-semibold border",
                            ROLE_COLORS[u.role] || "bg-slate-100 text-slate-700 border-slate-200"
                          )}
                        >
                          {u.role}
                        </span>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={u.active ? "Active" : "Inactive"} />
                      </TableCell>
                      <TableCell className="text-[11px] text-slate-500 whitespace-nowrap">
                        {formatDateTime(u.lastLoginAt)}
                      </TableCell>
                      <TableCell
                        className="text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          {isAdmin ? (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditStaff(u)}
                                className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-indigo-50 text-indigo-600 inline-flex items-center justify-center cursor-pointer"
                                title="Edit staff"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              {u.username !== "demo" && u._id !== currentUser?.id && !(u.role === "Admin" && data.kpis.administrators <= 1) ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await apiFetch(`/api/system/users/${u._id}`, { method: "DELETE" });
                                      toast.success("Staff removed");
                                      load();
                                    } catch (err: any) {
                                      toast.error(err?.message || "Cannot delete protected account");
                                    }
                                  }}
                                  className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-rose-50 text-rose-600 inline-flex items-center justify-center cursor-pointer"
                                  title="Delete staff"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <span
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/70 text-[10px] font-semibold text-slate-500"
                                  title="Protected Admin account"
                                >
                                  <Lock className="w-3 h-3" /> Protected
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                              <Lock className="w-3 h-3" /> Locked
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Roles & Permissions */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold">Roles &amp; Permissions</CardTitle>
          <p className="text-xs text-slate-500 mt-0.5">
            {data.roles.length} roles • Click edit on Manager, Staff, or Demo Admin to customize module permissions
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-40">ROLE</TableHead>
                  <TableHead>PERMISSIONS</TableHead>
                  <TableHead className="text-right w-20">USERS</TableHead>
                  <TableHead className="text-right w-24">ACTIONS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.roles.map((r: any) => (
                  <TableRow key={r._id}>
                    <TableCell className="text-xs font-bold text-slate-900">
                      <span className="inline-flex items-center gap-2">
                        {r.isLocked ? (
                          <Shield className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Shield className="w-4 h-4 text-indigo-600" />
                        )}
                        {r.name}
                      </span>
                    </TableCell>
                    <TableCell>
                      {r.isLocked ? (
                        <span className="text-xs font-semibold text-emerald-700">
                          Full unrestricted access (all modules, staff &amp; security)
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {(r.permissions || []).map((p: string) => (
                            <span
                              key={p}
                              className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-[11px] font-medium text-slate-700"
                            >
                              {p.replace(":", ".")}
                            </span>
                          ))}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-right">
                      {r.userCount ?? 0}
                    </TableCell>
                    <TableCell className="text-right">
                      {r.isLocked || r.name === "Admin" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/70 text-[11px] font-semibold text-emerald-700">
                          <Lock className="w-3 h-3" /> Protected
                        </span>
                      ) : isAdmin ? (
                        <button
                          type="button"
                          onClick={() => setEditingRole(r)}
                          className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-indigo-50 text-indigo-600 inline-flex items-center justify-center cursor-pointer"
                          title="Edit permissions"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <Lock className="w-3 h-3" /> Admin Only
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Add / Edit Staff Modal */}
      <Dialog open={openModal} onOpenChange={setOpenModal}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingStaffId ? "Edit Staff Member" : "Add Staff Member"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveStaff} className="space-y-3.5">
            <ImageUploadField
              label="Profile Photo (Link or ImgBB Upload)"
              value={form.avatar || ""}
              onChange={(url) => setForm({ ...form, avatar: url })}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Full Name *</Label>
                <Input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Username *</Label>
                <Input
                  required
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Email Address *</Label>
                <Input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Mobile Number</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>{editingStaffId ? "New Password (optional)" : "Password *"}</Label>
                <Input
                  type="password"
                  required={!editingStaffId}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Role {editingStaffIsProtected && "(Protected)"}</Label>
                <select
                  disabled={editingStaffIsProtected}
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white disabled:bg-slate-100 disabled:text-slate-500"
                >
                  {data.roles.map((r: any) => (
                    <option key={r._id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <span className="text-xs font-medium text-slate-700">
                Account Active {editingStaffIsProtected && "(Protected Admin)"}
              </span>
              <Switch
                disabled={editingStaffIsProtected}
                checked={!!form.active}
                onCheckedChange={(v) => setForm({ ...form, active: v })}
              />
            </div>
            <Button type="submit" size="lg" className="w-full">
              {editingStaffId ? "Update Staff Account" : "Create Staff Account"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Role Permissions Modal */}
      <Dialog open={!!editingRole} onOpenChange={(o) => !o && setEditingRole(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Permissions — {editingRole?.name}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2.5 py-2">
            {(data.allPermissions || []).map((perm: string) => {
              const checked = (editingRole?.permissions || []).includes(perm);
              return (
                <label
                  key={perm}
                  className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200/60 text-xs cursor-pointer"
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(v) =>
                      setEditingRole((prev: any) => ({
                        ...prev,
                        permissions: v
                          ? [...(prev.permissions || []), perm]
                          : (prev.permissions || []).filter((p: string) => p !== perm),
                      }))
                    }
                  />
                  {perm.replace(":", ".")}
                </label>
              );
            })}
          </div>
          <Button size="lg" className="w-full mt-2" onClick={saveRolePerms}>
            Save Permissions
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
