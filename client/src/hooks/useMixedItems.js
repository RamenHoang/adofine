import { useState, useEffect, useRef, useCallback } from 'react';
import { API_URL } from '../config';

const withLink = (item) => ({ ...item, _linkBasePath: item.type === 'jewelry' ? '/jewelry' : '/portfolio' });

/**
 * Random mix of gemstones + jewelry from GET /api/home/mixed.
 * - limit mode (paginated=false): one request, `limit` items (0 = all).
 * - paginated mode: `pageSize` items per loadMore(); the seed keeps the random order stable across pages.
 * Nothing is fetched until `ready` is true.
 */
export default function useMixedItems({ ready = true, limit = 0, paginated = false, pageSize = 9 }) {
    const seed = useRef(Math.floor(Math.random() * 1000000000)).current;
    const [items, setItems] = useState([]);
    const [hasMore, setHasMore] = useState(false);
    const loading = useRef(false);
    const started = useRef(false);
    const offset = useRef(0);

    const loadMore = useCallback(async () => {
        if (loading.current) return;
        loading.current = true;
        try {
            const size = paginated ? pageSize : limit;
            const res = await fetch(`${API_URL}/api/home/mixed?limit=${size}&offset=${offset.current}&seed=${seed}`);
            const data = await res.json();
            offset.current += data.length;
            setItems(prev => [...prev, ...data.map(withLink)]);
            setHasMore(paginated && data.length === size);
        } catch (error) {
            console.error('Error fetching mixed items:', error);
        } finally {
            loading.current = false;
        }
    }, [paginated, pageSize, limit, seed]);

    useEffect(() => {
        if (!ready || started.current) return;
        started.current = true;
        loadMore();
    }, [ready, loadMore]);

    return { items, hasMore, loadMore };
}
