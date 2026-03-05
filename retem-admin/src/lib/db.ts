
export const COLLECTION_USERS = 'retem_admin_users';
export const COLLECTION_PRODUCTS = 'retem_admin_products';
export const COLLECTION_POSTS = 'retem_admin_posts';
export const COLLECTION_REPORTS = 'retem_admin_reports';
export const COLLECTION_VERIFICATIONS = 'retem_admin_verifications';
export const COLLECTION_REVIEWS = 'retem_admin_reviews';

// Helper
const getLS = (key: string) => {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
};
const setLS = (key: string, val: any) => localStorage.setItem(key, JSON.stringify(val));

// --- Users ---
export async function fetchAllUsers() {
    return getLS(COLLECTION_USERS);
}

export async function updateUserDoc(uid: string, data: any) {
    const items = getLS(COLLECTION_USERS);
    const idx = items.findIndex((i: any) => i.id === uid);
    if (idx >= 0) {
        items[idx] = { ...items[idx], ...data };
        setLS(COLLECTION_USERS, items);
    }
}

// --- Products ---
export async function fetchAllProducts() {
    return getLS(COLLECTION_PRODUCTS);
}

export async function updateProductDoc(id: string, data: any) {
    const items = getLS(COLLECTION_PRODUCTS);
    const idx = items.findIndex((i: any) => i.id === id);
    if (idx >= 0) {
        items[idx] = { ...items[idx], ...data };
        setLS(COLLECTION_PRODUCTS, items);
    }
}

// --- Posts ---
export async function fetchAllPosts() {
    return getLS(COLLECTION_POSTS);
}

export async function deletePostDoc(id: string) {
    const items = getLS(COLLECTION_POSTS);
    const newItems = items.filter((i: any) => i.id !== id);
    setLS(COLLECTION_POSTS, newItems);
}

// --- Reports ---
export async function fetchAllReports() {
    return getLS(COLLECTION_REPORTS);
}

export async function updateReportDoc(id: string, data: any) {
    const items = getLS(COLLECTION_REPORTS);
    const idx = items.findIndex((i: any) => i.id === id);
    if (idx >= 0) {
        items[idx] = { ...items[idx], ...data };
        setLS(COLLECTION_REPORTS, items);
    }
}

// --- Verifications ---
export async function fetchAllVerifications() {
    return getLS(COLLECTION_VERIFICATIONS);
}

export async function updateVerificationDoc(id: string, data: any) {
    const items = getLS(COLLECTION_VERIFICATIONS);
    const idx = items.findIndex((i: any) => i.id === id);
    if (idx >= 0) {
        items[idx] = { ...items[idx], ...data };
        setLS(COLLECTION_VERIFICATIONS, items);
    }
}

// --- Reviews ---
export async function fetchAllReviews() {
    return getLS(COLLECTION_REVIEWS);
}
