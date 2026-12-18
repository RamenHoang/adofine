import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from './Button';

const PortfolioGrid = ({
  items = [],
  filters = [],
  activeFilter = '',
  onFilterChange,
  sectionTitle = '',
  sectionSubtitle = '',
  sectionBg = '',
  categoryLabel = 'PORTFOLIO',
  linkBasePath = '/portfolio',
  numColumns = 4,
  showFilters = true,
  sectionPadding = '80px 0',
  hasMore = false,
  onLoadMore,
  loading = false
}) => {

  // Smooth tab switch: keep showing the current tab (and its height) until the new tab's
  // data has arrived and its images are loaded, then swap and animate the height change.
  const [shown, setShown] = useState({ items, filter: activeFilter });
  const latestItems = useRef(items);
  latestItems.current = items;
  // Parents pass a new array on every render; compare by content instead of identity
  const itemsKey = items.map(item => `${item._linkBasePath || linkBasePath}-${item.id}`).join(',');
  const swapToken = useRef(0);
  useEffect(() => {
    if (loading) return;
    const nextItems = latestItems.current;
    const token = ++swapToken.current;
    if (shown.filter === activeFilter) {
      // Same tab (first load, infinite scroll, data refresh): show right away
      setShown({ items: nextItems, filter: activeFilter });
      return;
    }
    const preload = Promise.all(nextItems.map(item => new Promise(resolve => {
      if (!item.image) return resolve();
      const img = new Image();
      img.onload = img.onerror = resolve;
      img.src = item.image;
    })));
    const timeout = new Promise(resolve => setTimeout(resolve, 2000));
    Promise.race([preload, timeout]).then(() => {
      if (token === swapToken.current) setShown({ items: nextItems, filter: activeFilter });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey, activeFilter, loading]);

  // Animate the grid height from the old tab's height to the new one's
  const wrapRef = useRef(null);
  const lastHeight = useRef(0);
  const lastFilter = useRef(shown.filter);
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || lastFilter.current === shown.filter) return;
    lastFilter.current = shown.filter;
    const from = lastHeight.current;
    const to = wrap.scrollHeight;
    if (!from || from === to) return;
    wrap.style.height = `${from}px`;
    wrap.style.overflow = 'hidden';
    void wrap.offsetHeight; // force reflow so the transition starts from `from`
    wrap.style.height = `${to}px`;
    let fallback;
    const done = (e) => {
      if (e && (e.target !== wrap || e.propertyName !== 'height')) return;
      clearTimeout(fallback);
      wrap.removeEventListener('transitionend', done);
      wrap.style.height = '';
      wrap.style.overflow = '';
      lastHeight.current = wrap.offsetHeight;
    };
    wrap.addEventListener('transitionend', done);
    fallback = setTimeout(done, 700);
  }, [shown.filter]);
  useEffect(() => {
    // Remember the settled height for the next tab switch
    const wrap = wrapRef.current;
    if (wrap && !wrap.style.height) lastHeight.current = wrap.offsetHeight;
  });

  // Infinite scroll: call onLoadMore when the sentinel below the grid comes into view
  const sentinelRef = useRef(null);
  useEffect(() => {
    if (!hasMore || !onLoadMore || !sentinelRef.current) return;
    const observer = new IntersectionObserver(
      entries => { if (entries[0].isIntersecting) onLoadMore(); },
      { rootMargin: '300px' }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [hasMore, onLoadMore, shown.items.length, shown.filter, activeFilter]);

  // Distribute items into columns vertically
  const distributeIntoColumns = (items, numColumns) => {
    const columns = Array.from({ length: numColumns }, () => []);
    items.forEach((item, index) => {
      const columnIndex = index % numColumns;
      columns[columnIndex].push(item);
    });
    return columns;
  };

  const columnsToDisplay = distributeIntoColumns(shown.items, numColumns);
  const columnWidth = (100 / numColumns).toFixed(2);

  return (
    <section className="portfolio-section">
      <div className="container text-center">

        {/* Header */}
        <h2 className="section-title">{sectionTitle}</h2>
        <p className="section-subtitle">{sectionSubtitle}</p>

        {/* Filters */}
        {showFilters && filters.length > 0 && (
          <div className="filters">
            {filters.map(filter => (
              <Button
                key={filter}
                variant="default"
                size="medium"
                active={activeFilter === filter}
                onClick={() => onFilterChange(filter)}
              >
                {filter}
              </Button>
            ))}
          </div>
        )}

        {/* Gallery Grid */}
        <div className="grid-wrap" ref={wrapRef}>
        <div className="grid">
          {columnsToDisplay.map((column, colIndex) => (
            <div key={colIndex} className="column" style={{ '--col-width': `${columnWidth}%` }}>
              {column.map((item, rowIndex) => (
                <div
                  key={`${shown.filter}-${item._linkBasePath || linkBasePath}-${item.id}`}
                  className="grid-item"
                  style={{ '--stagger': (rowIndex * numColumns + colIndex) % 9 }}
                >
                  <Link to={`${item._linkBasePath || linkBasePath}/${item.id}`} className="frame-link">
                    <div className="frame">
                      <img
                        src={item.image}
                        alt={item.title}
                        onLoad={e => e.currentTarget.classList.add('loaded')}
                        onError={e => e.currentTarget.classList.add('loaded')}
                      />
                      <div className="overlay">
                        {/* <div className="icons"> */}
                        {/* <span className="icon-btn">🔗</span> */}
                        {/* <a href="#" className="icon-btn">🔍</a> */}
                        {/* </div> */}
                        <div className="details">
                          {/* <h3>{categoryLabel}</h3> */}
                          <div className="meta">
                            <h3><strong>{item.title}</strong></h3>
                            {item.price && <p>{item.price}</p>}
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          ))}
        </div>
        </div>
        {hasMore && shown.filter === activeFilter && <div ref={sentinelRef} style={{ height: 1 }} />}

      </div>
      <style>{`
        .portfolio-section {
          padding: ${sectionPadding};
          ${sectionBg ? `background-image: url('${sectionBg}');` : 'background: transparent;'}
          background-attachment: fixed;
          background-position: center;
          background-repeat: no-repeat;
          background-size: cover;
          position: relative;
          color: #fff;
        }
        .portfolio-section::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: ${sectionBg ? 'rgba(0,0,0,0.7)' : 'transparent'};
          pointer-events: none;
        }
        .container {
          position: relative;
          z-index: 1;
        }
        .text-center { 
          text-align: center; 
        }
        
        .filters {
          margin-bottom: 40px;
          display: flex;
          justify-content: center;
          gap: 15px;
          flex-wrap: wrap;
        }
        .btn {
          background: transparent;
          border: 1px solid #ddd;
          border-radius: 6px;
          color: #fff;
          padding: 10px 25px;
          text-transform: uppercase;
          font-size: var(--filter-font-size, 0.85rem);
          cursor: pointer;
          letter-spacing: 1px;
          transition: all 0.3s;
        }
        .btn:hover {
          border-color: #d31e44;
        }
        .btn.active {
          background: #d31e44;
          border-color: #d31e44;
        }
        .btn.active:hover {
          opacity: 0.9;
        }

        .grid-wrap {
          transition: height 0.45s ease;
        }
        .grid {
          display: flex;
          gap: 30px;
          justify-content: center;
        }
        .column {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 30px;
          justify-content: center;
          max-width: var(--col-width);
          width: 100%;
        }
        .grid-item {
          width: 100%;
          animation: gridItemIn 0.5s ease both;
          animation-delay: calc(var(--stagger, 0) * 50ms);
        }
        @keyframes gridItemIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: none; }
        }
        .frame-link {
          display: block;
          text-decoration: none;
          color: inherit;
          cursor: pointer;
        }
        .frame {
          padding: 10px;
          background: #fff;
          box-shadow: 0 5px 15px rgba(0,0,0,0.5);
          position: relative;
          overflow: hidden;
          transition: transform 0.3s ease;
        }
        .frame-link:hover .frame {
          transform: translateY(-5px);
        }
        .frame img {
          width: 100%;
          height: auto;
          display: block;
          opacity: 0;
          transition: opacity 0.4s ease;
        }
        .frame img.loaded {
          opacity: 1;
        }
        .frame:hover .overlay {
          opacity: 1;
        }
        .overlay {
          position: absolute;
          top: 10px;
          left: 10px;
          right: 10px;
          bottom: 10px;
          background: rgba(0, 0, 0, 0.5);
          opacity: 0;
          transition: opacity 0.3s ease;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 20px;
        }
        .icons {
          display: flex;
          gap: 15px;
        }
        .icon-btn {
          width: 40px;
          height: 40px;
          border: 2px solid #fff;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fff;
          font-size: 1.2rem;
          text-decoration: none;
          transition: transform 0.2s;
        }
        .icon-btn:hover {
          background: #fff;
          color: var(--primary-color);
          transform: scale(1.1);
        }
        .details {
          text-align: right;
          border-right: 2px solid #fff;
          padding-right: 15px;
          color: #fff;
        }
        .details h3 {
          font-size: 1.5rem;
          margin-bottom: 5px;
          font-weight: 300;
          letter-spacing: 1px;
        }
        .meta {
          font-size: 0.9rem;
          font-style: bold;
        }

        @media (max-width: 1024px) {
          .grid {
            gap: 20px;
          }
          .column {
            max-width: 50% !important;
          }
        }
        @media (max-width: 768px) {
          .column {
            max-width: 100% !important;
          }
          .grid {
            flex-direction: column;
          }
        }
      `}</style>
    </section>
  );
};

export default PortfolioGrid;
