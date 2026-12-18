import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { API_URL } from '../config';
import PortfolioGrid from './PortfolioGrid';
import useMixedItems from '../hooks/useMixedItems';

const PAGE_SIZE = 9;

const Frames = ({ isHome = false }) => {
  const [searchParams] = useSearchParams();
  const [activeFilter, setActiveFilter] = useState(searchParams.get('filter') || 'ALL');
  const [frames, setFrames] = useState([]);
  const [filters, setFilters] = useState(['ALL']);
  const [config, setConfig] = useState({});
  const [categories, setCategories] = useState([]);
  // Related gemstones, tagged with the filter they belong to so a stale result is never shown
  const [related, setRelated] = useState({ filter: 'ALL', items: [] });
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch jewelry items
        const jewelryResponse = await fetch(`${API_URL}/api/jewelry`);
        const jewelryData = await jewelryResponse.json();
        setFrames(jewelryData);

        // Fetch jewelry categories for filters
        const categoriesResponse = await fetch(`${API_URL}/api/jewelry-categories`);
        const categoriesData = await categoriesResponse.json();

        // Create filters array with "ALL" first, then category names
        const categoryFilters = categoriesData.map(cat => cat.name.toUpperCase());
        setFilters(['ALL', ...categoryFilters]);
        setCategories(categoriesData);

        // Fetch section configuration
        const settingsRes = await fetch(`${API_URL}/api/settings`);
        const settingsData = await settingsRes.json();
        setConfig(settingsData);
      } catch (error) {
        console.error('Error fetching jewelry:', error);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const filterParam = searchParams.get('filter');
    if (filterParam) {
      setActiveFilter(filterParam);
    } else {
      setActiveFilter('ALL');
    }
  }, [searchParams]);

  useEffect(() => {
    if (activeFilter === 'ALL' || categories.length === 0) return;
    const category = categories.find(cat => cat.name.toUpperCase() === activeFilter);
    if (!category) {
      setRelated({ filter: activeFilter, items: [] });
      return;
    }
    let cancelled = false;
    fetch(`${API_URL}/api/gemstones/by-jewelry-category/${category.id}`)
      .then(res => res.json())
      .then(data => {
        if (!cancelled) setRelated({ filter: activeFilter, items: data.map(item => ({ ...item, _linkBasePath: '/portfolio' })) });
      })
      .catch(err => {
        console.error('Error fetching related gemstones:', err);
        if (!cancelled) setRelated({ filter: activeFilter, items: [] });
      });
    return () => { cancelled = true; };
  }, [activeFilter, categories]);

  // True while the current category tab is still waiting for its related items
  const relatedLoading = activeFilter !== 'ALL' && related.filter !== activeFilter;
  const relatedGemstones = related.filter === activeFilter ? related.items : [];

  const visibleFrames = activeFilter === 'ALL'
    ? frames
    : frames.filter(f => (f.category_name || '').toUpperCase() === activeFilter);

  // Defaults apply only once settings have loaded, so they don't flash on first paint
  const configLoaded = Object.keys(config).length > 0;
  const sectionTitle = configLoaded ? (config.JEWELRY_SECTION_TITLE || 'LOẠI TRANG SỨC') : '';
  const sectionDesc = configLoaded ? (config.JEWELRY_SECTION_DESC || 'Các mẫu thiết kế độc đáo và sang trọng') : '';
  const sectionBg = configLoaded ? (config.JEWELRY_SECTION_BG || 'https://placehold.co/1920x1080/111/FFF?text=Jewelry+BG') : '';
  const numColumns = parseInt(config.JEWELRY_GRID_COLUMNS) || 4;

  const homeMaxItems = parseInt(config.JEWELRY_HOME_MAX_ITEMS) || 0;

  // ALL tab: random mix of jewelry + gemstones from the server
  // (home: up to homeMaxItems; own page: PAGE_SIZE per scroll)
  const mixed = useMixedItems({
    ready: !isHome || configLoaded,
    limit: homeMaxItems,
    paginated: !isHome,
    pageSize: PAGE_SIZE
  });

  // Category tabs on the own page: reveal PAGE_SIZE more per scroll
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [activeFilter]);
  const showMore = useCallback(() => setVisibleCount(c => c + PAGE_SIZE), []);

  const categoryFrames = [...visibleFrames, ...relatedGemstones];
  let displayedFrames, hasMore = false, onLoadMore;
  if (activeFilter === 'ALL') {
    displayedFrames = mixed.items;
    hasMore = mixed.hasMore;
    onLoadMore = mixed.loadMore;
  } else if (isHome) {
    displayedFrames = homeMaxItems > 0 ? categoryFrames.slice(0, homeMaxItems) : categoryFrames;
  } else {
    displayedFrames = categoryFrames.slice(0, visibleCount);
    hasMore = visibleCount < categoryFrames.length;
    onLoadMore = showMore;
  }

  return (
    <PortfolioGrid
      items={displayedFrames}
      filters={filters}
      activeFilter={activeFilter}
      onFilterChange={setActiveFilter}
      sectionTitle={sectionTitle}
      sectionSubtitle={sectionDesc}
      sectionBg={sectionBg}
      categoryLabel="TRANG SỨC"
      linkBasePath="/jewelry"
      numColumns={numColumns}
      hasMore={hasMore}
      onLoadMore={onLoadMore}
      loading={relatedLoading}
    />
  );
};

export default Frames;
