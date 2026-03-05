import React, { useState, useMemo, useEffect } from 'react';
import { Search, Trash2, Eye, MessageSquare } from 'lucide-react';
import * as db from '../lib/db';

export default function PostsPage() {
    const [search, setSearch] = useState('');
    const [refresh, setRefresh] = useState(0);
    const [allPosts, setAllPosts] = useState<any[]>([]);
    const [allUsers, setAllUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            const [postsData, usersData] = await Promise.all([
                db.fetchAllPosts(),
                db.fetchAllUsers()
            ]);
            setAllPosts(postsData);
            setAllUsers(usersData);
            setLoading(false);
        };
        load();
    }, [refresh]);

    const posts = useMemo(() => {
        let list = allPosts;
        const users = allUsers;
        list = list.map((p: any) => ({
            ...p,
            author: users.find((u: any) => u.id === p.authorId),
        }));
        if (search) list = list.filter((p: any) =>
            p.content?.toLowerCase().includes(search.toLowerCase())
        );
        return list.reverse();
    }, [search, refresh, allPosts, allUsers]);

    const deletePost = async (postId: string) => {
        if (!confirm("Are you sure you want to delete this post?")) return;
        try {
            await db.deletePostDoc(postId);
            setRefresh(r => r + 1);
        } catch (error) {
            console.error("Failed to delete post", error);
            alert("Failed to delete post");
        }
    };

    const formatDate = (d: string) => {
        try { return new Date(d).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
        catch { return d; }
    };

    if (loading) return <div>Loading posts...</div>;

    return (
        <div>
            <div className="page-header">
                <h1>Community Posts</h1>
                <p>커뮤니티 게시글 관리</p>
            </div>

            <div className="flex items-center mb-4">
                <div className="search-bar">
                    <Search size={16} color="var(--text-muted)" />
                    <input placeholder="Search posts..." value={search} onChange={e => setSearch(e.target.value)} />
                </div>
            </div>

            <div className="card">
                <table>
                    <thead>
                        <tr><th>Author</th><th>Content</th><th>Tags</th><th>Likes</th><th>Comments</th><th>Date</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                        {posts.map((p: any) => (
                            <tr key={p.id}>
                                <td>
                                    <div className="flex items-center gap-2">
                                        <img src={p.author?.profileImage} alt="" className="user-avatar" />
                                        <span style={{ fontWeight: 600, fontSize: 13 }}>{p.author?.fullName || 'Unknown'}</span>
                                    </div>
                                </td>
                                <td>
                                    <div style={{ fontSize: 13, maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {p.content}
                                    </div>
                                </td>
                                <td>
                                    <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                                        {(p.tags || []).slice(0, 2).map((tag: string, i: number) => (
                                            <span key={i} style={{ fontSize: 11, background: 'var(--accent-bg)', color: 'var(--accent)', padding: '2px 8px', borderRadius: 6 }}>
                                                #{tag}
                                            </span>
                                        ))}
                                    </div>
                                </td>
                                <td style={{ fontSize: 13 }}>{p.likes || 0}</td>
                                <td style={{ fontSize: 13 }}>
                                    <div className="flex items-center gap-2">
                                        <MessageSquare size={13} /> {p.commentsCount || 0}
                                    </div>
                                </td>
                                <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{formatDate(p.createdAt)}</td>
                                <td>
                                    <button className="btn btn-sm btn-outline" style={{ color: 'var(--danger)' }} onClick={() => deletePost(p.id)}>
                                        <Trash2 size={13} /> Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {posts.length === 0 && (
                            <tr><td colSpan={7} className="empty-state"><h3>No posts found</h3></td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
