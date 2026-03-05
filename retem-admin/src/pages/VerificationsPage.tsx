import React, { useState, useMemo, useEffect } from 'react';
import { Check, X, Clock, FileText, Camera } from 'lucide-react';
import * as db from '../lib/db';

export default function VerificationsPage() {
    const [filter, setFilter] = useState('all');
    const [refresh, setRefresh] = useState(0);
    const [allVerifications, setAllVerifications] = useState<any[]>([]);
    const [allUsers, setAllUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            const [verifsData, usersData] = await Promise.all([
                db.fetchAllVerifications(),
                db.fetchAllUsers()
            ]);
            setAllVerifications(verifsData);
            setAllUsers(usersData);
            setLoading(false);
        };
        load();
    }, [refresh]);

    const verifications = useMemo(() => {
        let list = allVerifications;
        const users = allUsers;
        list = list.map((v: any) => ({ ...v, user: users.find((u: any) => u.id === v.userId) }));
        if (filter !== 'all') list = list.filter((v: any) => v.status === filter);
        return list.reverse();
    }, [filter, refresh, allVerifications, allUsers]);

    const handleAction = async (userId: string, action: 'approved' | 'rejected') => {
        try {
            // Find verification doc id - in a real app, verification ID should be passed directly or found via query
            const verification = allVerifications.find(v => v.userId === userId);
            if (!verification) {
                alert("Verification record not found");
                return;
            }

            // Update verification
            await db.updateVerificationDoc(verification.id, { status: action });

            // Update user
            const user = allUsers.find(u => u.id === userId);
            if (user) {
                const updates: any = {
                    verificationStatus: action,
                    verified: action === 'approved'
                };
                if (action === 'approved') {
                    updates.trustScore = Math.max(user.trustScore || 0, 50);
                }
                await db.updateUserDoc(userId, updates);
            }

            setRefresh(r => r + 1);
        } catch (error) {
            console.error("Failed to update verification", error);
            alert("Failed to update verification");
        }
    };

    const statusBadge = (status: string) => {
        const map: any = { pending: 'badge-yellow', approved: 'badge-green', rejected: 'badge-red' };
        const icons: any = { pending: Clock, approved: Check, rejected: X };
        const Icon = icons[status] || Clock;
        return (
            <span className={`badge ${map[status] || 'badge-gray'}`}>
                <Icon size={12} style={{ marginRight: 4 }} /> {status}
            </span>
        );
    };

    const idTypeLabel = (type: string) => {
        const map: any = {
            passport: '🛂 Passport',
            driver_license: '🪪 Driver License',
            national_id: '🆔 National ID',
            alien_registration: '📋 Alien Registration',
        };
        return map[type] || type;
    };

    const formatDate = (d: string) => {
        try { return new Date(d).toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' }); }
        catch { return d; }
    };

    if (loading) return <div>Loading verifications...</div>;

    return (
        <div>
            <div className="page-header">
                <h1>Verifications</h1>
                <p>신원 인증 요청 관리</p>
            </div>

            <div className="flex items-center mb-4">
                <div className="filter-tabs">
                    {['all', 'pending', 'approved', 'rejected'].map(f => (
                        <button key={f} className={`filter-tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
                            {f.charAt(0).toUpperCase() + f.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            <div className="card">
                <table>
                    <thead>
                        <tr><th>User</th><th>ID Type</th><th>Submitted</th><th>Status</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                        {verifications.map((v: any, idx: number) => (
                            <tr key={idx}>
                                <td>
                                    <div className="flex items-center gap-2">
                                        <img src={v.user?.profileImage} alt="" className="user-avatar" />
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: 13 }}>{v.user?.fullName || 'Unknown'}</div>
                                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{v.user?.email}</div>
                                        </div>
                                    </div>
                                </td>
                                <td style={{ fontSize: 13 }}>{idTypeLabel(v.idType)}</td>
                                <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{formatDate(v.submittedAt)}</td>
                                <td>{statusBadge(v.status)}</td>
                                <td>
                                    {v.status === 'pending' ? (
                                        <div className="flex gap-2">
                                            <button className="btn btn-sm btn-primary" onClick={() => handleAction(v.userId, 'approved')}>
                                                <Check size={13} /> Approve
                                            </button>
                                            <button className="btn btn-sm btn-outline" style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}
                                                onClick={() => handleAction(v.userId, 'rejected')}>
                                                <X size={13} /> Reject
                                            </button>
                                        </div>
                                    ) : (
                                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Processed</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {verifications.length === 0 && (
                            <tr><td colSpan={5} className="empty-state"><h3>No verification requests</h3></td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
