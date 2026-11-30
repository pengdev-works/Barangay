import React, { useEffect, useRef, useState } from 'react';
import { Building2, Calendar, Camera, Eraser, KeyRound, Mail, PenTool, ShieldCheck, Trash2, Upload, User as UserIcon } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../api/auth.api';
import { getErrorMessage } from '../api/client';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';

function resizeImageToDataUrl(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not supported'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export function ProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sigInputRef = useRef<HTMLInputElement | null>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  const [profile, setProfile] = useState<any>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl || null);
  const [signatureUrl, setSignatureUrl] = useState<string | null>(user?.signatureUrl || null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingSignature, setSavingSignature] = useState(false);
  const [hasDrawnSignature, setHasDrawnSignature] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [contactNumber, setContactNumber] = useState('');
  const [purokOrSitio, setPurokOrSitio] = useState('');
  const [address, setAddress] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setLoadingProfile(true);
    authApi
      .me()
      .then((data: any) => {
        setProfile(data);
        setFirstName(data.firstName || '');
        setLastName(data.lastName || '');
        setAvatarUrl(data.avatarUrl ?? null);
        setSignatureUrl(data.signatureUrl ?? null);
        if (data.resident) {
          setContactNumber(data.resident.contactNumber || '');
          setPurokOrSitio(data.resident.purokOrSitio || '');
          setAddress(data.resident.address || '');
        }
      })
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoadingProfile(false));
  }, []);

  if (!user) return null;

  const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase();

  const passwordChecks = {
    length: newPassword.length >= 8,
    upper: /[A-Z]/.test(newPassword),
    lower: /[a-z]/.test(newPassword),
    number: /[0-9]/.test(newPassword),
    match: newPassword.length > 0 && newPassword === confirmPassword,
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await authApi.updateProfile({
        firstName,
        lastName,
        ...(profile?.resident ? { contactNumber, purokOrSitio, address } : {}),
      });
      await refreshUser();
      showToast('Profile updated successfully', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      showToast('Password updated. Please sign in again.', 'success');
      await logout();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file (JPG, PNG, or WebP)', 'error');
      return;
    }
    setUploadingAvatar(true);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      await authApi.updateProfile({ avatarUrl: dataUrl });
      setAvatarUrl(dataUrl);
      await refreshUser();
      showToast('Profile photo updated', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    setUploadingAvatar(true);
    try {
      await authApi.updateProfile({ avatarUrl: null });
      setAvatarUrl(null);
      await refreshUser();
      showToast('Profile photo removed', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCanvasPoint(e);
    ctx.strokeStyle = '#0f294a';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    isDrawingRef.current = true;
    setHasDrawnSignature(true);
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const ctx = sigCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    isDrawingRef.current = false;
  };

  const clearSignaturePad = () => {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnSignature(false);
  };

  const saveDrawnSignature = async () => {
    const canvas = sigCanvasRef.current;
    if (!canvas || !hasDrawnSignature) {
      showToast('Please draw your signature first', 'error');
      return;
    }
    setSavingSignature(true);
    try {
      const dataUrl = canvas.toDataURL('image/png');
      await authApi.updateProfile({ signatureUrl: dataUrl });
      setSignatureUrl(dataUrl);
      await refreshUser();
      showToast('Official E-Signature saved', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSavingSignature(false);
    }
  };

  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a PNG or JPG image', 'error');
      return;
    }
    setSavingSignature(true);
    try {
      const dataUrl = await resizeImageToDataUrl(file, 400);
      await authApi.updateProfile({ signatureUrl: dataUrl });
      setSignatureUrl(dataUrl);
      await refreshUser();
      showToast('Signature image uploaded', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSavingSignature(false);
      if (sigInputRef.current) sigInputRef.current.value = '';
    }
  };

  const handleRemoveSignature = async () => {
    setSavingSignature(true);
    try {
      await authApi.updateProfile({ signatureUrl: null });
      setSignatureUrl(null);
      await refreshUser();
      showToast('E-Signature removed', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSavingSignature(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Civic Navy Profile Header */}
      <div className="bg-gradient-to-r from-[#0c2240] to-[#163b6b] text-white rounded-xl p-6 shadow-sm border-b-4 border-amber-400">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={`${user.firstName} ${user.lastName}`}
                  className="w-16 h-16 rounded-full object-cover border-2 border-amber-400 bg-white"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-white/15 border-2 border-amber-400 flex items-center justify-center text-xl font-bold text-white">
                  {initials}
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarSelected}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                title="Change profile photo"
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 flex items-center justify-center shadow-md border-2 border-[#0c2240] transition-colors disabled:opacity-60"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                {user.firstName} {user.lastName}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-blue-100 mt-1">
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-amber-300" />
                  {user.email}
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                  {user.role.replace(/_/g, ' ')}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-amber-300" />
                  {user.barangay ? user.barangay.name : 'Municipality of La Paz, Abra'}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-medium text-amber-300 hover:text-amber-200 underline underline-offset-2 disabled:opacity-60"
                >
                  {uploadingAvatar ? 'Uploading...' : avatarUrl ? 'Change Photo' : 'Upload Photo'}
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={handleRemoveAvatar}
                    className="inline-flex items-center gap-1 text-xs text-blue-200 hover:text-red-300 transition-colors disabled:opacity-60"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <StatusBadge status={user.accountStatus} />
            {profile?.resident && <StatusBadge status={profile.resident.verificationStatus} />}
          </div>
        </div>
      </div>

      {/* Account Metadata Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-500">Assigned Jurisdiction</div>
            <div className="text-sm font-semibold text-slate-900 truncate">
              {profile?.barangay ? `${profile.barangay.name} (${profile.barangay.code})` : 'Municipal-Wide'}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Last Sign-In</div>
            <div className="text-sm font-semibold text-slate-900">
              {loadingProfile
                ? 'Loading...'
                : profile?.lastLoginAt
                  ? new Date(profile.lastLoginAt).toLocaleString()
                  : 'Current session'}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center shrink-0">
            <UserIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Member Since</div>
            <div className="text-sm font-semibold text-slate-900">
              {loadingProfile
                ? 'Loading...'
                : profile?.createdAt
                  ? new Date(profile.createdAt).toLocaleDateString()
                  : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Personal & Residency Information */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-semibold text-slate-900">Personal Information</h3>
            <p className="text-xs text-slate-500">
              Keep your name and contact details accurate for official records.
            </p>
          </div>

          {profile?.resident && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs">
              <div>
                <span className="text-slate-500 block">Resident Code</span>
                <span className="font-mono font-semibold text-slate-900">
                  {profile.resident.residentCode}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Residency Status</span>
                <span className="font-semibold text-slate-900">{profile.resident.residencyStatus}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Civil Status</span>
                <span className="font-semibold text-slate-900">{profile.resident.civilStatus}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Birth Date</span>
                <span className="font-semibold text-slate-900">
                  {new Date(profile.resident.birthDate).toLocaleDateString()}
                </span>
              </div>
            </div>
          )}

          <form onSubmit={handleProfileSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">First Name</label>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Last Name</label>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {profile?.resident && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Contact Number</label>
                  <input
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="09XXXXXXXXX"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Purok / Sitio</label>
                  <input
                    value={purokOrSitio}
                    onChange={(e) => setPurokOrSitio(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Complete Address</label>
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </>
            )}

            <div className="sm:col-span-2 flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-[#0f294a] hover:bg-[#163b6b] disabled:opacity-60 text-white px-5 py-2 text-sm font-medium"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>

        {/* Security & Password */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-blue-800" />
            <div>
              <h3 className="text-base font-semibold text-slate-900">Account Security</h3>
              <p className="text-xs text-slate-500">Update your password regularly.</p>
            </div>
          </div>

          <form onSubmit={handlePasswordChange} className="space-y-3.5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="text-xs text-slate-500 space-y-1 pt-1">
              <div className={passwordChecks.length ? 'text-emerald-700 font-medium' : ''}>
                • At least 8 characters
              </div>
              <div className={passwordChecks.upper ? 'text-emerald-700 font-medium' : ''}>
                • One uppercase letter
              </div>
              <div className={passwordChecks.lower ? 'text-emerald-700 font-medium' : ''}>
                • One lowercase letter
              </div>
              <div className={passwordChecks.number ? 'text-emerald-700 font-medium' : ''}>
                • One number
              </div>
              <div className={passwordChecks.match ? 'text-emerald-700 font-medium' : ''}>
                • Passwords match
              </div>
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="w-full rounded-lg bg-[#0f294a] hover:bg-[#163b6b] disabled:opacity-60 text-white px-5 py-2.5 text-sm font-medium"
            >
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>

      {/* Official E-Signature (Barangay Captain / Officials) */}
      {user.role !== 'RESIDENT' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PenTool className="w-4 h-4 text-[#0f294a]" />
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Official E-Signature
                </h3>
                <p className="text-xs text-slate-500">
                  Used on approved barangay clearances, indigency, and residency certificates.
                </p>
              </div>
            </div>
            {signatureUrl && (
              <button
                type="button"
                disabled={savingSignature}
                onClick={handleRemoveSignature}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 px-3 py-1.5 text-xs font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove Signature
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            <div className="space-y-3">
              <div className="text-xs font-medium text-slate-700">
                Draw Signature Below (Mouse or Touch)
              </div>
              <canvas
                ref={sigCanvasRef}
                width={420}
                height={150}
                onPointerDown={startDrawing}
                onPointerMove={draw}
                onPointerUp={stopDrawing}
                onPointerLeave={stopDrawing}
                className="w-full h-36 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 cursor-crosshair touch-none"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={clearSignaturePad}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Clear
                </button>
                <button
                  type="button"
                  disabled={savingSignature || !hasDrawnSignature}
                  onClick={saveDrawnSignature}
                  className="rounded-lg bg-[#0f294a] hover:bg-[#163b6b] disabled:opacity-50 text-white px-4 py-1.5 text-xs font-medium"
                >
                  {savingSignature ? 'Saving...' : 'Save Drawn Signature'}
                </button>
                <input
                  ref={sigInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleSignatureUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={savingSignature}
                  onClick={() => sigInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload PNG/JPG
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-700">Current Saved Signature</div>
              <div className="h-36 rounded-lg border border-slate-200 bg-white flex items-center justify-center p-4">
                {signatureUrl ? (
                  <img
                    src={signatureUrl}
                    alt="Official E-Signature"
                    className="max-h-28 max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-slate-400">No e-signature saved yet.</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
