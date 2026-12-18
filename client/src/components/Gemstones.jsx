import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { API_URL } from '../config';
import PortfolioGrid from './PortfolioGrid';
import useMixedItems from '../hooks/useMixedItems';

const PAGE_SIZE = 9;

const Portfolio = ({ isHome = false }) => {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const [filter, setFilter] = useState(searchParams.get('filter') || 'ALL');
    const [items, setItems] = useState([]);
    const [config, setConfig] = useState({});
    const [categories, setCategories] = useState([]);
    // Related jewelry, tagged with the filter it belongs to so a stale result is never shown
    const [related, setRelated] = useState({ filter: 'ALL', items: [] });
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch Items
                const response = await fetch(`${API_URL}/api/gemstones`);
                const data = await response.json();
                setItems(data);

                // Fetch Categories
                const categoriesRes = await fetch(`${API_URL}/api/gemstone-categories`);
                const categoriesData = await categoriesRes.json();
                setCategories(categoriesData);

                // Fetch Config
                const settingsRes = await fetch(`${API_URL}/api/settings`);
                const settingsData = await settingsRes.json();
                setConfig(settingsData);
            } catch (error) {
                console.error('Error fetching data:', error);
            }
        };
        fetchData();
    }, []);

    useEffect(() => {
        const filterParam = searchParams.get('filter');
        if (filterParam) {
            setFilter(filterParam);
        } else {
            setFilter('ALL');
        }
    }, [searchParams]);

    useEffect(() => {
        if (filter === 'ALL' || categories.length === 0) return;
        const category = categories.find(cat => cat.name === filter);
        if (!category) {
            setRelated({ filter, items: [] });
            return;
        }
        let cancelled = false;
        fetch(`${API_URL}/api/jewelry/by-gemstone-category/${category.id}`)
            .then(res => res.json())
            .then(data => {
                if (!cancelled) setRelated({ filter, items: data.map(item => ({ ...item, _linkBasePath: '/jewelry' })) });
            })
            .catch(err => {
                console.error('Error fetching related jewelry:', err);
                if (!cancelled) setRelated({ filter, items: [] });
            });
        return () => { cancelled = true; };
    }, [filter, categories]);

    // True while the current category tab is still waiting for its related items
    const relatedLoading = filter !== 'ALL' && related.filter !== filter;
    const relatedJewelry = related.filter === filter ? related.items : [];

    const filteredItems = filter === 'ALL' ? items : items.filter(item => {
        // Filter by category name or gemstone_category_id
        if (item.gemstone_category_id) {
            const category = categories.find(cat => cat.id === item.gemstone_category_id);
            return category && category.name === filter;
        }
        return item.category && item.category.toUpperCase() === filter;
    });

    // Defaults apply only once settings have loaded, so they don't flash on first paint
    const configLoaded = Object.keys(config).length > 0;
    const sectionTitle = configLoaded ? (config.GEM_SECTION_TITLE || 'CÁC LOẠI ĐÁ') : '';
    const sectionDesc = configLoaded ? (config.GEM_SECTION_DESC || 'Khám phá vẻ đẹp vĩnh cửu của những viên đá quý thiên nhiên') : '';
    const sectionBg = configLoaded ? (config.GEM_SECTION_BG || 'https://placehold.co/1920x1080/111/FFF?text=Parallax+BG') : '';
    const numColumns = parseInt(config.GEM_GRID_COLUMNS) || 4;

    const filters = ['ALL', ...categories.map(cat => cat.name)];

    const homeMaxItems = parseInt(config.GEM_HOME_MAX_ITEMS) || 0;

    // ALL tab: random mix of gemstones + jewelry from the server
    // (home: up to homeMaxItems; own page: PAGE_SIZE per scroll)
    const mixed = useMixedItems({
        ready: !isHome || configLoaded,
        limit: homeMaxItems,
        paginated: !isHome,
        pageSize: PAGE_SIZE
    });

    // Category tabs on the own page: reveal PAGE_SIZE more per scroll
    useEffect(() => { setVisibleCount(PAGE_SIZE); }, [filter]);
    const showMore = useCallback(() => setVisibleCount(c => c + PAGE_SIZE), []);

    const categoryItems = [...filteredItems, ...relatedJewelry];
    let displayedItems, hasMore = false, onLoadMore;
    if (filter === 'ALL') {
        displayedItems = mixed.items;
        hasMore = mixed.hasMore;
        onLoadMore = mixed.loadMore;
    } else if (isHome) {
        displayedItems = homeMaxItems > 0 ? categoryItems.slice(0, homeMaxItems) : categoryItems;
    } else {
        displayedItems = categoryItems.slice(0, visibleCount);
        hasMore = visibleCount < categoryItems.length;
        onLoadMore = showMore;
    }

    return (
        <PortfolioGrid
            items={displayedItems}
            filters={filters}
            activeFilter={filter}
            onFilterChange={setFilter}
            sectionTitle={sectionTitle}
            sectionSubtitle={sectionDesc}
            sectionBg={sectionBg}
            categoryLabel={t('gemstones.title').toUpperCase()}
            linkBasePath="/portfolio"
            numColumns={numColumns}
            hasMore={hasMore}
            onLoadMore={onLoadMore}
            loading={relatedLoading}
        />
    );
};

export default Portfolio;
