"use client";

import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { Save, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState({
    fullName: "",
    username: "",
    phone: "",
    email: "",
    address: "",
  });
  const [pw, setPw] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (user) {
      setProfile({
        fullName: user.fullName || "",
        username: user.username || "",
        phone: user.phone || "",
        email: user.email || "",
        address: user.address || "",
      });
    }
  }, [user]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/admin-auth/profile", {
      method: "PUT",
      body: JSON.stringify(profile),
    });
    await refreshUser();
    toast.success("Profile updated");
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirmPassword) {
      return toast.error("New passwords do not match");
    }
    try {
      await apiFetch("/api/admin-auth/change-password", {
        method: "PUT",
        body: JSON.stringify({
          currentPassword: pw.currentPassword,
          newPassword: pw.newPassword,
        }),
      });
      setPw({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success("Password updated successfully");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold">Profile Details</CardTitle>
          <span className="text-[11px] text-indigo-600 flex items-center gap-1 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" /> {user?.authVerifiedBy || "better-auth+jwt"}
          </span>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Full Name</Label>
                <Input value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Username</Label>
                <Input value={profile.username} onChange={(e) => setProfile({ ...profile, username: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Mobile Number</Label>
                <Input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Email Address</Label>
                <Input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Address</Label>
              <Input value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
            </div>
            <Button type="submit" size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white">
              <Save className="w-3.5 h-3.5 mr-1.5" /> Save Profile
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Change Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={changePassword} className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Current Password *</Label>
              <Input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">New Password *</Label>
              <Input type="password" required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Confirm New Password *</Label>
              <Input type="password" required value={pw.confirmPassword} onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })} />
            </div>
            <Button type="submit" size="sm" variant="outline">
              Update Password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
