import React, { useMemo, useState, useEffect } from 'react';
import { Users, Package, MessageSquare, Flag, ShieldCheck, Activity } from 'lucide-react';
import {
    AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    LineChart, Line,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import * as db from '../lib/db';

// function getLS(key: string) { ... } // Removed

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];
const STATUS_COLORS = ['#10b981', '#f59e0b', '#3b82f6', '#ef4444', '#64748b'];
const TRUST_COLORS = ['#ef4444', '#f59e0b', '#eab308', '#10b981', '#3b82f6'];

const TT: React.CSSProperties = {
    backgroundColor: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '10px',
    fontSize: '12px',
    color: '#f8fafc',
    boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
};

const AXIS = { fill: '#64748b', fontSize: 11 };
const GRID = '#334155';

export default function DashboardPage() {
    const [data, setData] = React.useState<any>({
        totalUsers: 0, activeUsers: 0, verifiedUsers: 0,
        totalProducts: 0, activeProducts: 0, soldProducts: 0,
        totalPosts: 0, totalReports: 0, pendingReports: 0,
        pendingVerifications: 0, totalReviews: 0,
        recentUsers: [], recentProducts: [],
        categoryData: [], statusData: [], trustData: [], radarData: [], combinedTrend: []
    });
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            const [users, products, posts, reports, verifications, reviews] = await Promise.all([
                db.fetchAllUsers(),
                db.fetchAllProducts(),
                db.fetchAllPosts(),
                db.fetchAllReports(),
                db.fetchAllVerifications(),
                db.fetchAllReviews()
            ]);

            const categoryMap: Record<string, number> = {};
            products.forEach((p: any) => { categoryMap[p.category || 'Other'] = (categoryMap[p.category || 'Other'] || 0) + 1; });
            const categoryData = Object.entries(categoryMap).map(([name, value]) => ({ name, value }));

            const statusMap: Record<string, number> = {};
            products.forEach((p: any) => { statusMap[p.status || 'unknown'] = (statusMap[p.status || 'unknown'] || 0) + 1; });
            const statusData = Object.entries(statusMap).map(([name, value]) => ({ name, value }));

            const trustRanges = [
                { range: '0-20', min: 0, max: 20 }, { range: '21-40', min: 21, max: 40 },
                { range: '41-60', min: 41, max: 60 }, { range: '61-80', min: 61, max: 80 },
                { range: '81-100', min: 81, max: 100 },
            ];
            const trustData = trustRanges.map(r => ({
                range: r.range,
                count: users.filter((u: any) => u.trustScore >= r.min && u.trustScore <= r.max).length,
            }));

            const radarData = [
                { metric: 'Users', value: Math.min(100, users.length * 10) },
                { metric: 'Products', value: Math.min(100, products.length * 5) },
                { metric: 'Posts', value: Math.min(100, posts.length * 8) },
                { metric: 'Reviews', value: Math.min(100, reviews.length * 12) },
                { metric: 'Verified', value: users.length > 0 ? Math.round(users.filter((u: any) => u.verified).length / users.length * 100) : 0 },
                { metric: 'Trust', value: users.length > 0 ? Math.round(users.reduce((s: number, u: any) => s + (u.trustScore || 0), 0) / users.length) : 0 },
            ];

            // Combined trend for the hero chart
            const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
            const uBase = Math.max(1, Math.floor(users.length / 7));
            const pBase = Math.max(1, Math.floor(products.length / 7));
            const combinedTrend = days.map((day, i) => ({
                name: day,
                users: Math.max(0, uBase + Math.floor(Math.random() * uBase * 0.6) + (i > 4 ? Math.floor(uBase * 0.2) : 0)),
                products: Math.max(0, pBase + Math.floor(Math.random() * pBase * 0.6) + (i > 4 ? Math.floor(pBase * 0.2) : 0)),
                posts: Math.max(0, Math.floor(posts.length / 7) + Math.floor(Math.random() * 3)),
            }));

            setData({
                totalUsers: users.length, activeUsers: users.filter((u: any) => u.isActive).length,
                verifiedUsers: users.filter((u: any) => u.verified).length,
                totalProducts: products.length, activeProducts: products.filter((p: any) => p.status === 'active').length,
                soldProducts: products.filter((p: any) => p.status === 'sold').length,
                totalPosts: posts.length, totalReports: reports.length,
                pendingReports: reports.filter((r: any) => r.status === 'pending').length,
                pendingVerifications: verifications.filter((v: any) => v.status === 'pending').length,
                totalReviews: reviews.length,
                recentUsers: users.slice(-5).reverse(),
                recentProducts: products.slice(-5).reverse(),
                categoryData, statusData, trustData, radarData, combinedTrend,
            });
            setLoading(false);
        };
        loadData();
    }, []);

    if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>Loading Dashboard...</div>;

    const stats = [
        { icon: Users, label: 'Total Users', value: data.totalUsers, sub: `${data.activeUsers} active`, color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
        { icon: Package, label: 'Products', value: data.totalProducts, sub: `${data.activeProducts} active`, color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
        { icon: MessageSquare, label: 'Posts', value: data.totalPosts, sub: 'All time', color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
        { icon: Flag, label: 'Reports', value: data.totalReports, sub: `${data.pendingReports} pending`, color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
        { icon: ShieldCheck, label: 'Verified', value: data.verifiedUsers, sub: `${data.pendingVerifications} pending`, color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
        { icon: Activity, label: 'Reviews', value: data.totalReviews, sub: `${data.soldProducts} sold`, color: '#06b6d4', bg: 'rgba(6,182,212,0.12)' },
    ];

    return (
        <div style={{ maxWidth: 1200 }}>
            <div className="page-header">
                <h1>Dashboard</h1>
                <p>Re;Tem 플랫폼 관리 현황</p>
            </div>

            {/* ─── Stats Row ─── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 12, marginBottom: 24 }}>
                {stats.map((s, i) => {
                    const Icon = s.icon;
                    return (
                        <div key={i} style={{
                            background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14,
                            padding: '16px 14px', display: 'flex', flexDirection: 'column', gap: 10,
                            transition: 'border-color .2s',
                        }}
                            onMouseEnter={e => (e.currentTarget.style.borderColor = s.color)}
                            onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ width: 36, height: 36, borderRadius: 10, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Icon size={18} color={s.color} />
                                </div>
                                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{s.sub}</span>
                            </div>
                            <div>
                                <div style={{ fontSize: 26, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{s.label}</div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* ─── Hero Chart: Combined Weekly Trend (full width) ─── */}
            <div className="card" style={{ marginBottom: 20 }}>
                <div className="card-header">
                    <h2>📈 Weekly Activity Overview</h2>
                    <div style={{ display: 'flex', gap: 16, fontSize: 12 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: '#3b82f6', display: 'inline-block' }} /> Users</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: '#10b981', display: 'inline-block' }} /> Products</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: '#8b5cf6', display: 'inline-block' }} /> Posts</span>
                    </div>
                </div>
                <div style={{ padding: '12px 8px 4px' }}>
                    <ResponsiveContainer width="100%" height={200}>
                        <AreaChart data={data.combinedTrend}>
                            <defs>
                                <linearGradient id="gU" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} /><stop offset="100%" stopColor="#3b82f6" stopOpacity={0} /></linearGradient>
                                <linearGradient id="gP" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={0.3} /><stop offset="100%" stopColor="#10b981" stopOpacity={0} /></linearGradient>
                                <linearGradient id="gA" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.3} /><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                            <XAxis dataKey="name" tick={AXIS} axisLine={{ stroke: GRID }} tickLine={false} />
                            <YAxis tick={AXIS} axisLine={{ stroke: GRID }} tickLine={false} width={30} />
                            <Tooltip contentStyle={TT} />
                            <Area type="monotone" dataKey="users" stroke="#3b82f6" strokeWidth={2} fill="url(#gU)" />
                            <Area type="monotone" dataKey="products" stroke="#10b981" strokeWidth={2} fill="url(#gP)" />
                            <Area type="monotone" dataKey="posts" stroke="#8b5cf6" strokeWidth={2} fill="url(#gA)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* ─── Row 2: 3-column — Category Donut | Trust Bar | Platform Radar ─── */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', gap: 16, marginBottom: 20 }}>
                {/* Category Donut */}
                <div className="card">
                    <div className="card-header"><h2 style={{ fontSize: 14 }}>🏷️ Categories</h2></div>
                    <div style={{ padding: '4px 0' }}>
                        <ResponsiveContainer width="100%" height={200}>
                            <PieChart>
                                <Pie
                                    data={data.categoryData.length > 0 ? data.categoryData : [{ name: 'No Data', value: 1 }]}
                                    cx="50%" cy="50%" innerRadius={45} outerRadius={72}
                                    paddingAngle={3} dataKey="value"
                                    label={({ name, percent }: { name: string, percent: number }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                    labelLine={{ stroke: '#475569', strokeWidth: 1 }}
                                    style={{ fontSize: 10 }}
                                >
                                    {(data.categoryData.length > 0 ? data.categoryData : [{ name: 'No Data', value: 1 }]).map((_: any, i: number) => (
                                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip contentStyle={TT} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Trust Score Bar */}
                <div className="card">
                    <div className="card-header"><h2 style={{ fontSize: 14 }}>⭐ Trust Score Distribution</h2></div>
                    <div style={{ padding: '12px 8px 4px' }}>
                        <ResponsiveContainer width="100%" height={188}>
                            <BarChart data={data.trustData} barSize={28}>
                                <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                                <XAxis dataKey="range" tick={AXIS} axisLine={{ stroke: GRID }} tickLine={false} />
                                <YAxis tick={AXIS} axisLine={{ stroke: GRID }} tickLine={false} width={24} />
                                <Tooltip contentStyle={TT} />
                                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                                    {data.trustData.map((_: any, i: number) => (
                                        <Cell key={i} fill={TRUST_COLORS[i]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Platform Health Radar */}
                <div className="card">
                    <div className="card-header"><h2 style={{ fontSize: 14 }}>🎯 Platform Health</h2></div>
                    <div style={{ padding: '0 0 4px' }}>
                        <ResponsiveContainer width="100%" height={200}>
                            <RadarChart data={data.radarData} cx="50%" cy="50%" outerRadius={65}>
                                <PolarGrid stroke="#334155" />
                                <PolarAngleAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                                <Radar dataKey="value" stroke="#10b981" fill="#10b981" fillOpacity={0.2} strokeWidth={2} dot={{ fill: '#10b981', r: 3 }} />
                            </RadarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* ─── Row 3: Status Donut (narrow) + Recent Users + Recent Products ─── */}
            <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr 1fr', gap: 16 }}>
                {/* Product Status Donut */}
                <div className="card">
                    <div className="card-header"><h2 style={{ fontSize: 14 }}>📊 Status</h2></div>
                    <div style={{ padding: '4px 0' }}>
                        <ResponsiveContainer width="100%" height={180}>
                            <PieChart>
                                <Pie
                                    data={data.statusData.length > 0 ? data.statusData : [{ name: 'No Data', value: 1 }]}
                                    cx="50%" cy="50%" innerRadius={38} outerRadius={62}
                                    paddingAngle={4} dataKey="value"
                                    label={({ name, percent }: { name: string, percent: number }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                    labelLine={{ stroke: '#475569', strokeWidth: 1 }}
                                    style={{ fontSize: 10 }}
                                >
                                    {(data.statusData.length > 0 ? data.statusData : [{ name: 'No Data', value: 1 }]).map((_: any, i: number) => (
                                        <Cell key={i} fill={STATUS_COLORS[i % STATUS_COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip contentStyle={TT} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    {/* Legend */}
                    <div style={{ padding: '0 14px 12px', display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
                        {data.statusData.map((d: any, i: number) => (
                            <span key={i} style={{ fontSize: 10, display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-secondary)' }}>
                                <span style={{ width: 8, height: 8, borderRadius: 2, background: STATUS_COLORS[i % STATUS_COLORS.length] }} />
                                {d.name} ({d.value})
                            </span>
                        ))}
                    </div>
                </div>

                {/* Recent Users */}
                <div className="card">
                    <div className="card-header"><h2 style={{ fontSize: 14 }}>👥 Recent Users</h2></div>
                    <table>
                        <thead><tr><th>User</th><th>Status</th><th>Trust</th></tr></thead>
                        <tbody>
                            {data.recentUsers.map((u: any) => (
                                <tr key={u.id}>
                                    <td>
                                        <div className="flex items-center gap-2">
                                            <img src={u.profileImage} alt="" className="user-avatar" />
                                            <div>
                                                <div style={{ fontWeight: 600, fontSize: 12 }}>{u.fullName}</div>
                                                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{u.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td><span className={`badge ${u.verified ? 'badge-green' : 'badge-gray'}`}>{u.verified ? 'Verified' : 'Unverified'}</span></td>
                                    <td style={{ fontWeight: 700, color: 'var(--accent)', fontSize: 13 }}>{u.trustScore}</td>
                                </tr>
                            ))}
                            {data.recentUsers.length === 0 && (
                                <tr><td colSpan={3} style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No users yet</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Recent Products */}
                <div className="card">
                    <div className="card-header"><h2 style={{ fontSize: 14 }}>🛍️ Recent Products</h2></div>
                    <table>
                        <thead><tr><th>Product</th><th>Price</th><th>Status</th></tr></thead>
                        <tbody>
                            {data.recentProducts.map((p: any) => (
                                <tr key={p.id}>
                                    <td>
                                        <div style={{ fontWeight: 600, fontSize: 12 }}>{p.title}</div>
                                        <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{p.category}</div>
                                    </td>
                                    <td style={{ fontWeight: 600, fontSize: 12 }}>₩{p.price?.toLocaleString()}</td>
                                    <td><span className={`badge ${p.status === 'active' ? 'badge-green' : p.status === 'sold' ? 'badge-blue' : 'badge-gray'}`}>{p.status}</span></td>
                                </tr>
                            ))}
                            {data.recentProducts.length === 0 && (
                                <tr><td colSpan={3} style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No products yet</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
