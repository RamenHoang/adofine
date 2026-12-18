import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { API_URL } from '../config';
import PortfolioGrid from './PortfolioGrid';

const Portfolio = ({ isHome = false }) => {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const [filter, setFilter] = useState(searchParams.get('filter') || 'ALL');
    const [items, setItems] = useState([]);
    const [config, setConfig] = useState({});
    const [categories, setCategories] = useState([]);
    const [relatedJewelry, setRelatedJewelry] = useState([]);
    const [mixedAll, setMixedAll] = useState([]);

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

                // Home "ALL" tab: random mix of gemstones + jewelry, picked by the server
                if (isHome) {
                    const limit = parseInt(settingsData.GEM_HOME_MAX_ITEMS) || 0;
                    const mixedRes = await fetch(`${API_URL}/api/home/mixed?limit=${limit}`);
                    const mixedData = await mixedRes.json();
                    setMixedAll(mixedData.map(item => ({ ...item, _linkBasePath: item.type === 'jewelry' ? '/jewelry' : '/portfolio' })));
                }
            } catch (error) {
                console.error('Error fetching data:', error);
            }
        };
        fetchData();
    }, [isHome]);

    useEffect(() => {
        const filterParam = searchParams.get('filter');
        if (filterParam) {
            setFilter(filterParam);
        } else {
            setFilter('ALL');
        }
    }, [searchParams]);

    useEffect(() => {
        if (filter === 'ALL' || categories.length === 0) {
            setRelatedJewelry([]);
            return;
        }
        const category = categories.find(cat => cat.name === filter);
        if (!category) return;
        fetch(`${API_URL}/api/jewelry/by-gemstone-category/${category.id}`)
            .then(res => res.json())
            .then(data => setRelatedJewelry(data.map(item => ({ ...item, _linkBasePath: '/jewelry' }))))
            .catch(err => console.error('Error fetching related jewelry:', err));
    }, [filter, categories]);

    const filteredItems = filter === 'ALL' ? items : items.filter(item => {
        // Filter by category name or gemstone_category_id
        if (item.gemstone_category_id) {
            const category = categories.find(cat => cat.id === item.gemstone_category_id);
            return category && category.name === filter;
        }
        return item.category && item.category.toUpperCase() === filter;
    });

    // Defaults
    const sectionTitle = config.GEM_SECTION_TITLE || 'CÁC LOẠI ĐÁ';
    const sectionDesc = config.GEM_SECTION_DESC || 'Khám phá vẻ đẹp vĩnh cửu của những viên đá quý thiên nhiên';
    const sectionBg = config.GEM_SECTION_BG || 'https://placehold.co/1920x1080/111/FFF?text=Parallax+BG';
    const numColumns = parseInt(config.GEM_GRID_COLUMNS) || 4;

    const filters = ['ALL', ...categories.map(cat => cat.name)];

    const allItems = isHome && filter === 'ALL' ? mixedAll : [...filteredItems, ...relatedJewelry];
    const homeMaxItems = parseInt(config.GEM_HOME_MAX_ITEMS) || 0;
    const displayedItems = isHome && homeMaxItems > 0 ? allItems.slice(0, homeMaxItems) : allItems;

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
        />
    );
};

export default Portfolio;
