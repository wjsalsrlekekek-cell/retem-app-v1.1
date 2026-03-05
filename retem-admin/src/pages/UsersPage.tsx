import React, { useState, useMemo, useEffect } from 'react';
import { Search, BadgeCheck, Ban, Shield } from 'lucide-react';
import * as db from '../lib/db';

export default function UsersPage() {
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');
    const [refresh, setRefresh] = useState(0);
    const [allUsers, setAllUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            const data = await db.fetchAllUsers();
            setAllUsers(data);
            setLoading(false);
        };
        load();
    }, [refresh]);

    const users = useMemo(() => {
        let list = allUsers;
        if (search) list = list.filter((u: any) =>
            u.fullName?.toLowerCase().includes(search.toLowerCase()) ||
            u.email?.toLowerCase().includes(search.toLowerCase())
        );
        if (filter === 'verified') list = list.filter((u: any) => u.verified);
        if (filter === 'unverified') list = list.filter((u: any) => !u.verified);
        if (filter === 'inactive') list = list.filter((u: any) => !u.isActive);
        return list;
    }, [search, filter, allUsers]);

    const toggleActive = async (userId: string, currentStatus: boolean) => {
        try {
            await db.updateUserDoc(userId, { isActive: !currentStatus });
            setRefresh(r => r + 1);
        } catch (error) {
            console.error("Failed to update user status", error);
            alert("Failed to update user status");
        }
    };

    if (loading) return <div>Loading users...</div>;

    return (
        <div>
            <div className="page-header">
                <h1>Users</h1>
                <p>사용자 관리 및 모니터링</p>
            </div>

            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                    <div className="search-bar">
                        <Search size={16} color="var(--text-muted)" />
                        <input placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} />
                    </div>
                    <div className="filter-tabs">
                        {['all', 'verified', 'unverified', 'inactive'].map(f => (
                            <button key={f} className={`filter-tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
                                {f.charAt(0).toUpperCase() + f.slice(1)} {f === 'all' ? `(${allUsers.length})` : ''}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="card">
                <table>
                    <thead>
                        <tr>
                            <th>User</th>
                            <th>Language</th>
                            <th>Location</th>
                            <th>Trust Score</th>
                            <th>Verified</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((u: any) => (
                            <tr key={u.id}>
                                <td>
                                    <div className="flex items-center gap-2">
                                        <img src={u.profileImage} alt="" className="user-avatar" />
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: 13 }}>{u.fullName}</div>
                                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{u.email}</div>
                                        </div>
                                    </div>
                                </td>
                                <td><span style={{ fontSize: 13 }}>{u.language?.toUpperCase()}</span></td>
                                <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{u.location}</td>
                                <td style={{ fontWeight: 700, color: u.trustScore >= 100 ? 'var(--accent)' : 'var(--warning)' }}>{u.trustScore}</td>
                                <td>
                                    <span className={`badge ${u.verified ? 'badge-green' : 'badge-gray'}`}>
                                        {u.verified ? '✓ Verified' : 'Unverified'}
                                    </span>
                                </td>
                                <td>
                                    <span className={`badge ${u.isActive ? 'badge-green' : 'badge-red'}`}>
                                        {u.isActive ? 'Active' : 'Disabled'}
                                    </span>
                                </td>
                                <td>
                                    <button
                                        className={`btn btn-sm ${u.isActive ? 'btn-outline' : 'btn-primary'}`}
                                        onClick={() => toggleActive(u.id, u.isActive)}
                                    >
                                        {u.isActive ? <><Ban size={13} /> Disable</> : <><BadgeCheck size={13} /> Enable</>}
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {users.length === 0 && (
                            <tr><td colSpan={7} className="empty-state"><h3>No users found</h3></td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
