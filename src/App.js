import React, { useState, useEffect } from 'react';
import { motion,  AnimatePresence } from 'framer-motion';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGithub, faLinkedin, faGoogle } from '@fortawesome/free-brands-svg-icons';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './App.css';


// Images inside articles.
//   ![alt](images/cat.gif)                -> picture, path relative to public/articles/
//   ![alt](images/cat.gif "A caption")    -> picture with a caption underneath
//   ![sticker](images/cat.gif)            -> small tilted sticker floating on the right
//   ![sticker-left](images/cat.gif)       -> same, floating on the left
//   ![sticker-inline](images/cat.gif)     -> tiny sticker sitting inside the sentence
//   ![alt](images/clip.mp4)               -> looping, muted video (lighter than a big gif)
const resolveArticleSrc = (src = '') =>
  /^(https?:|data:|\/)/.test(src) ? src : `${process.env.PUBLIC_URL}/articles/${src.replace(/^\.\//, '')}`;

const ArticleImage = ({ src, alt = '', title }) => {
  const url = resolveArticleSrc(src);
  const sticker = /^sticker(-left|-inline)?$/i.exec(alt.trim());
  if (sticker) {
    const side = (sticker[1] || '-right').slice(1).toLowerCase();
    return <img src={url} alt="" aria-hidden="true" loading="lazy" className={`article-sticker article-sticker-${side}`} />;
  }
  const media = /\.(mp4|webm|mov)$/i.test(url)
    ? <video src={url} autoPlay loop muted playsInline aria-label={alt} className="article-media" />
    : <img src={url} alt={alt} loading="lazy" className="article-media" />;
  return (
    <span className="article-figure">
      {media}
      {title && <span className="article-caption">{title}</span>}
    </span>
  );
};

// Links inside articles. Citation numbers ([^1] in markdown) jump to the reference
// list and back by scrolling, so they don't change the page's #address.
// Outside links open in a new tab so the article stays open.
const ArticleLink = ({ href = '', children, node, ...rest }) => {
  // Footnote links (#user-content-fn-…) scroll within the article; other
  // hash links such as #research/audio/<slug> navigate as usual.
  if (href.startsWith('#') && !href.startsWith('#research') && !href.startsWith('#projects') && !href.startsWith('#home')) {
    const jump = (e) => {
      e.preventDefault();
      document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    return <a href={href} onClick={jump} {...rest}>{children}</a>;
  }
  const external = /^https?:/.test(href);
  return (
    <a href={href} {...rest} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
};

const markdownComponents = { img: ArticleImage, a: ArticleLink };

// The citation list at the end of an article gets a visible "References" heading.
const remarkRehypeOptions = {
  footnoteLabel: 'References',
  footnoteLabelProperties: { className: ['article-references-heading'] },
  footnoteBackLabel: 'Back to text',
};

const Timeline = ({ timelineData }) => {
    const [expandedItem, setExpandedItem] = useState(null);
    
    const handleItemClick = (index) => {
      // Toggle the expanded item
      setExpandedItem(expandedItem === index ? null : index);
    };
  
    return (
      <div className="timeline-container">
        <div className="timeline-line"></div>
        <ul className="timeline">
          {timelineData.map((item, index) => (
            <li
              key={index}
              className={`timeline-item ${expandedItem === index ? 'active' : ''}`}
              onClick={() => handleItemClick(index)}
            >
              <motion.div
                className={`timeline-content ${expandedItem === index ? 'expanded' : ''}`}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 0.9, y: 0 }}
                exit={{ opacity: 0, y: 50 }}
                transition={{ duration: 0.5 }}
              >
                <h3 className="timeline-title">{item.title}</h3>
                <span className="timeline-type">{item.type}</span>
                <p className="timeline-year">{item.year}</p>
                {expandedItem === index && (
                <ul className="timeline-details">
                    {item.details.map((detail, detailIndex) => (
                        <li key={detailIndex} className="timeline-detail-item">
                            {detail}
                        </li>
                    ))}
                </ul>
            )}
              </motion.div>
            </li>
          ))}
        </ul>
      </div>
    );
  };

// ---------- Pages ----------
// The site has three pages, chosen by the URL hash so links can be shared and
// Back/Forward work on GitHub Pages:
//   #home (or no hash)  -> About, Timeline, Contact
//   #research/...       -> Research topics & articles, Publications
//   #projects           -> Demos & projects you can try
// A hash can also name a section (e.g. #timeline-section): the page holding
// that section is shown and scrolled to it, so old links keep working.
const PAGES = [
  { id: 'home', label: 'Home', hash: '#home' },
  { id: 'research', label: 'Research', hash: '#research' },
  { id: 'projects', label: 'Projects', hash: '#projects' },
];

const HERO = {
  home: {
    title: "Hello! I'm Claudia",
    tagline: 'I think, therefore I am.',
  },
  research: {
    title: 'Research',
    tagline: "Articles, experiments, and things I've published.",
  },
  projects: {
    title: 'Projects',
    tagline: "Things I've built that you can try out.",
  },
};

const SECTION_PAGE = {
  'summary-section': 'home',
  'timeline-section': 'home',
  'contact-section': 'home',
  'research-section': 'research',
  'articles-section': 'research',
  'projects-section': 'research', // old anchor: it pointed at research projects
  'publications-section': 'research',
  'live-deployments-section': 'projects',
};

const pageFromHash = (hash) => {
  const h = hash.replace(/^#/, '');
  if (h.startsWith('research')) return 'research';
  if (h === 'projects') return 'projects';
  return SECTION_PAGE[h] || 'home';
};

// The section a hash points at, if any (e.g. "#timeline-section" -> "timeline-section").
const sectionFromHash = (hash) => {
  const h = hash.replace(/^#/, '');
  return SECTION_PAGE[h] ? h : null;
};

const navigateTo = (hash) => {
  if (window.location.hash === hash) {
    // Same hash: no hashchange event fires, so scroll by hand.
    const section = sectionFromHash(hash);
    if (section) document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    window.location.hash = hash;
  }
};

const SIDEBAR_ITEMS = [
  { label: 'Home', hash: '#home' },
  { label: 'About', hash: '#summary-section', sub: true },
  { label: 'Timeline', hash: '#timeline-section', sub: true },
  { label: 'Contact Me!', hash: '#contact-section', sub: true },
  { label: 'Research', hash: '#research' },
  { label: 'Publications', hash: '#publications-section', sub: true },
  { label: 'Projects', hash: '#projects' },
];

  // Sidebar Component
const Sidebar = ({ isOpen, onClose }) => (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="sidebar"
          initial={{ x: 300 }}
          animate={{ x: 0 }}
          exit={{ x: 300 }}
          transition={{ type: 'spring', stiffness: 200, damping: 25 }}
        >
          <button className="close-sidebar-btn" onClick={onClose} aria-label="Close menu">✕</button>
          <ul>
            {SIDEBAR_ITEMS.map((item) => (
              <li
                key={item.hash}
                className={item.sub ? 'sidebar-sub-item' : ''}
                onClick={() => navigateTo(item.hash)}
              >
                {item.label}
              </li>
            ))}
          </ul>
        </motion.div>
      )}
    </AnimatePresence>
  );

// Tabs under the hero for switching pages.
const PageNav = ({ current }) => (
  <nav className="page-nav" aria-label="Pages">
    {PAGES.map((p) => (
      <button
        key={p.id}
        className={`page-nav-link ${current === p.id ? 'page-nav-link-active' : ''}`}
        aria-current={current === p.id ? 'page' : undefined}
        onClick={() => navigateTo(p.hash)}
      >
        {p.label}
      </button>
    ))}
  </nav>
);
  
  // Floating Open Button
  const SidebarToggleButton = ({ onClick }) => (
    <button className="open-sidebar-btn" onClick={onClick}>
      ☰ Menu
    </button>
  );

// Appears after scrolling down a long page; takes you back to the top.
const BackToTop = () => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 900);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.button
          className="back-to-top"
          aria-label="Back to top"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.2 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          ↑ Top
        </motion.button>
      )}
    </AnimatePresence>
  );
};

// A publication abstract, cut to a few lines until "Read more" is clicked.
const Abstract = ({ children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="publication-abstract-text">
      <p className={`publication-details ${open ? '' : 'publication-details-clamped'}`}>{children}</p>
      <button className="publication-more" onClick={() => setOpen((o) => !o)}>
        {open ? 'Show less ▴' : 'Read more ▾'}
      </button>
    </div>
  );
};

const ProjectDetails = ({ project }) => (
  <motion.div
    className="project-details bg-gray-200 p-6 rounded-lg shadow-lg mt-4 w-full"
    initial={{ opacity: 0, y: 5 }}
    animate={{ opacity: 0.95, y: 0 }}
    exit={{ opacity: 0, y: 5 }}
    transition={{ duration: 0.5 }}
  >
    <div className="project-details-sections">
      {project.details.map((section, i) => (
        <div key={i} className="project-details-section">
          {section.topic && (
            <h4 className="project-details-topic">{section.topic}</h4>
          )}
          <ul className="project-details-list list-disc pl-6">
            {section.points.map((point, j) => (
              <li key={j} className="project-detail-item">{point}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>

    {project.links?.length > 0 && (
      <div className="project-details-section" style={{ marginTop: '1rem' }}>
        <ul className="project-details-list list-disc pl-6">
          {project.links.map((link) => (
            <li key={link.url} className="project-detail-item">
              {link.topic && (
                <span className="project-details-topic" style={{ display: 'inline', border: 'none', paddingLeft: 0, marginRight: '0.4rem' }}>
                  {link.topic}:
                </span>
              )}
              <a href={link.url} target="_blank" rel="noopener noreferrer" className="publication-link">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    )}

    {project.media && (
      <div className="project-media mt-4">
        {project.media.endsWith('.mp4') || project.media.endsWith('.mov') ? (
          <video controls className="media-element mx-auto max-w-full">
            <source src={project.media} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        ) : (
          <img src={project.media} alt={project.title} className="media-element mx-auto max-w-full" />
        )}
        {project.caption && (
          <p className="media-caption text-sm text-center mt-2">{project.caption}</p>
        )}
      </div>
    )}
  </motion.div>
);

// Research is organised by topic. Each article (manifest.json) and each research
// project carries a `topic` id matching one of these.
const researchTopics = [
  {
    id: 'audio',
    title: 'Audio AI',
    description: 'Speech and voice: speaker identity, voice-source analysis, and evaluating TTS and audio language models.',
  },
  {
    id: 'llm',
    title: 'LLMs & NLP',
    description: 'Code generation, instruction tuning, and language understanding.',
  },
  {
    id: 'ml',
    title: 'Other ML Work',
    description: 'Forecasting, computer vision, and other applied machine learning projects.',
  },
];

// Research views live in the URL hash so they can be linked to and the
// browser Back button works:  #research  |  #research/<topic>  |  #research/<topic>/<slug>
const parseResearchHash = () => {
  const m = window.location.hash.match(/^#research(?:\/([^/]+))?(?:\/([^/]+))?/);
  return m ? { topic: m[1] || null, slug: m[2] || null } : null;
};

// Below this width the two panes stack: the list, or the open item with a Back button.
const NARROW_QUERY = '(max-width: 899px)';

const Research = ({ projects }) => {
  const [articles, setArticles] = useState([]);
  const [route, setRoute] = useState(() => parseResearchHash() || { topic: null, slug: null });
  // The loaded article, tagged with its slug so a stale one is never shown.
  const [loaded, setLoaded] = useState({ slug: null, text: '' });
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState(null);
  const topRef = React.useRef(null);
  const readerRef = React.useRef(null);
  // Narrow screens only: the card whose article was last open inline.
  const lastOpenCard = React.useRef(null);
  const firstRender = React.useRef(true);
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW_QUERY).matches);

  useEffect(() => {
    const mq = window.matchMedia(NARROW_QUERY);
    const onChange = () => setNarrow(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    fetch(`${process.env.PUBLIC_URL}/articles/manifest.json`, { cache: 'no-cache' })
      .then((res) => res.json())
      .then(setArticles)
      .catch(() => setArticles([]));
  }, []);

  // Reading time for each article (about 200 words a minute).
  const [readMins, setReadMins] = useState({});
  useEffect(() => {
    let cancelled = false;
    articles.forEach((a) => {
      fetch(`${process.env.PUBLIC_URL}/articles/${a.slug}.md`, { cache: 'no-cache' })
        .then((res) => (res.ok ? res.text() : Promise.reject()))
        .then((text) => {
          const words = text.replace(/^\[\^[^\]]+\]:.*$/gm, '').split(/\s+/).filter(Boolean).length; // reference list doesn't count
          if (!cancelled) setReadMins((prev) => ({ ...prev, [a.slug]: Math.max(1, Math.round(words / 200)) }));
        })
        .catch(() => {});
    });
    return () => { cancelled = true; };
  }, [articles]);
  const readTime = (slug) => (readMins[slug] ? ` · ${readMins[slug]} min read` : '');

  // Follow the URL hash (clicks, Back/Forward, pasted links).
  useEffect(() => {
    const onHashChange = () => {
      const next = parseResearchHash();
      if (next) setRoute(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // "all" in the hash means no topic filter (#research/all/<slug>).
  const filterId = route.topic === 'all' ? null : route.topic;
  const activeTopic = researchTopics.find((t) => t.id === filterId) || null;

  // A tag picked under one topic may not exist under another: drop it on topic change.
  useEffect(() => { setActiveTag(null); }, [filterId]);

  // Opening an article closes any open project.
  useEffect(() => { if (route.slug) setSelectedProjectId(null); }, [route.slug]);

  // #research | #research/<topic> | #research/<topic or all>/<slug>
  const go = (topicId, slug) => {
    const parts = slug ? ['research', topicId || 'all', slug] : ['research', topicId];
    window.location.hash = parts.filter(Boolean).join('/');
  };

  // On narrow screens the item opens under its card; tapping the card again closes it.
  const selectArticle = (a) => {
    if (narrow && route.slug === a.slug) { clearSelection(); return; }
    go(filterId, a.slug);
  };
  const selectProject = (p) => {
    if (narrow && selectedProjectId === p.id) { clearSelection(); return; }
    setSelectedProjectId(p.id);
    if (route.slug) go(filterId);
  };
  const clearSelection = () => {
    setSelectedProjectId(null);
    if (route.slug) go(filterId);
  };
  // Changing the topic filter keeps whatever is open in the reader.
  const setFilter = (topicId) => go(topicId, route.slug);

  // ---------- Filtering ----------
  const q = searchQuery.trim().toLowerCase();
  const matches = (item, text) =>
    (!activeTag || item.tags?.includes(activeTag)) &&
    (!q || text.some((t) => t?.toLowerCase().includes(q)) || item.tags?.some((tag) => tag.toLowerCase().includes(q)));
  const toggleTag = (tag) => setActiveTag((prev) => (prev === tag ? null : tag));

  // Tags of everything in the selected topic (or all research), most used first.
  const inScope = [...articles, ...projects].filter((item) => !activeTopic || item.topic === activeTopic.id);
  const tagCounts = {};
  inScope.forEach((item) => item.tags?.forEach((tag) => { tagCounts[tag] = (tagCounts[tag] || 0) + 1; }));
  const allTags = Object.keys(tagCounts).sort((a, b) => tagCounts[b] - tagCounts[a] || a.localeCompare(b));

  const countFor = (topicId) =>
    articles.filter((a) => a.topic === topicId).length + projects.filter((p) => p.topic === topicId).length;
  const totalCount = articles.length + projects.length;

  const groups = (activeTopic ? [activeTopic] : researchTopics)
    .map((t) => ({
      topic: t,
      articles: articles
        .filter((a) => a.topic === t.id && matches(a, [a.title, a.summary]))
        .sort((a, b) => b.date.localeCompare(a.date)),
      projects: projects.filter((p) => p.topic === t.id && matches(p, [p.title, p.description])),
    }))
    .filter((g) => g.articles.length + g.projects.length > 0);

  // What the reader shows: the chosen item, or on wide screens the first item
  // in the list until something is chosen.
  const firstItem = groups[0] && (groups[0].articles[0]
    ? { slug: groups[0].articles[0].slug }
    : { projectId: groups[0].projects[0]?.id });
  const chosen = route.slug ? { slug: route.slug }
    : selectedProjectId != null ? { projectId: selectedProjectId } : null;
  const open = chosen || (!narrow ? firstItem : null) || {};
  const openSlug = open.slug || null;
  const openProjectId = open.projectId ?? null;
  const openKey = chosen ? (openSlug || `p${openProjectId}`) : null;

  const article = articles.find((a) => a.slug === openSlug);
  const project = projects.find((p) => p.id === openProjectId);
  const newest = [...articles].sort((a, b) => b.date.localeCompare(a.date))[0];

  // New item in the reader: start it from the top. On narrow screens the item
  // opens under its card, so bring that card to the top of the screen when
  // opening, and back into view when closing (if you had scrolled past it).
  const shownKey = openSlug || (openProjectId != null ? `p${openProjectId}` : null);
  React.useLayoutEffect(() => {
    if (readerRef.current) readerRef.current.scrollTop = 0;
  }, [shownKey]);
  React.useLayoutEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    if (!narrow) return;
    const cardFor = (key) => key && topRef.current?.querySelector(`[data-card="${key}"]`);
    if (openKey) {
      lastOpenCard.current = openKey;
      const card = cardFor(openKey);
      if (card) window.scrollTo({ top: card.getBoundingClientRect().top + window.scrollY - 8 });
    } else {
      const card = cardFor(lastOpenCard.current);
      lastOpenCard.current = null;
      if (card && card.getBoundingClientRect().top < 0) {
        window.scrollTo({ top: card.getBoundingClientRect().top + window.scrollY - 8 });
      }
    }
    // Only when the chosen item changes, not on resize.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openKey]);

  // Load the article whenever the route points at one.
  useEffect(() => {
    if (!openSlug) return;
    let cancelled = false;
    fetch(`${process.env.PUBLIC_URL}/articles/${openSlug}.md`, { cache: 'no-cache' })
      .then((res) => (res.ok ? res.text() : Promise.reject()))
      .then((text) => { if (!cancelled) setLoaded({ slug: openSlug, text }); })
      .catch(() => { if (!cancelled) setLoaded({ slug: openSlug, text: 'Sorry, this article could not be loaded.' }); });
    return () => { cancelled = true; };
  }, [openSlug]);


  const renderTags = (tags) => (
    <div className="article-card-tags">
      {tags?.map((tag) => (
        <span
          key={tag}
          className={`article-tag ${tag === activeTag || (q && tag.toLowerCase().includes(q)) ? 'article-tag-match' : ''}`}
          onClick={(e) => { e.stopPropagation(); toggleTag(tag); }}
        >
          {tag}
        </span>
      ))}
    </div>
  );

  const topicTitle = (id) => researchTopics.find((t) => t.id === id)?.title;

  // ---------- Right pane: the open article or project ----------
  // Line above the open item: kind, topic, date, and tags you can click to filter the list.
  const readerMeta = (kind, item) => (
    <div className="research-article-meta research-reader-meta">
      <span className="research-kind">{kind}</span>
      {topicTitle(item.topic) && <span>{topicTitle(item.topic)}</span>}
      {item.date && <span>{item.date}</span>}
      {kind === 'Article' && readMins[item.slug] && <span>{readMins[item.slug]} min read</span>}
      {renderTags(item.tags)}
    </div>
  );

  let reader;
  if (openSlug) {
    reader = (
      <>
        {article && readerMeta('Article', article)}
        <motion.div
          key={openSlug}
          className="article-markdown research-article"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          {loaded.slug !== openSlug ? (
            <p className="article-loading">Loading...</p>
          ) : (
            <ReactMarkdown remarkPlugins={[remarkGfm]} remarkRehypeOptions={remarkRehypeOptions} components={markdownComponents}>{loaded.text}</ReactMarkdown>
          )}
        </motion.div>
      </>
    );
  } else if (project) {
    reader = (
      <>
        {readerMeta('Project', project)}
        <motion.div
          key={project.id}
          className="article-markdown research-article"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          <h1>{project.title}</h1>
          <p><em>{project.description}</em></p>
          {project.media && (
            <figure className="research-project-media">
              {/\.(mp4|mov)$/i.test(project.media) ? (
                <video controls src={project.media} />
              ) : (
                <img src={project.media} alt={project.caption || project.title} />
              )}
              {project.caption && <figcaption>{project.caption}</figcaption>}
            </figure>
          )}
          {project.details.map((section, i) => (
            <React.Fragment key={i}>
              {section.topic && <h2>{section.topic}</h2>}
              <ul>
                {section.points.map((point, j) => <li key={j}>{point}</li>)}
              </ul>
            </React.Fragment>
          ))}
          {project.links?.length > 0 && (
            <>
              <h2>Links</h2>
              <ul>
                {project.links.map((link) => (
                  <li key={link.url}>
                    {link.topic && <strong>{link.topic}: </strong>}
                    <a href={link.url} target="_blank" rel="noopener noreferrer">{link.label}</a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </motion.div>
      </>
    );
  } else {
    reader = (
      <div className="research-reader-empty">
        <p>Pick an article or project from the list to read it here.</p>
        {newest && (
          <button className="research-show-more" onClick={() => selectArticle(newest)}>
            Start with the latest: {newest.title} →
          </button>
        )}
      </div>
    );
  }

  // Narrow screens: the open item, shown right under its card, with a close bar
  // that sticks to the top of the screen while you read.
  const inlineReader = (title) => (
    <div className="research-inline-reader">
      <div className="research-inline-bar">
        <span className="research-inline-title">{title}</span>
        <button className="research-inline-close" onClick={clearSelection}>✕ Close</button>
      </div>
      {reader}
      <button className="research-inline-close research-inline-close-bottom" onClick={clearSelection}>
        Close ▴
      </button>
    </div>
  );

  return (
    <div className="articles-container research-layout" ref={topRef}>
      <div className="research-filters-block">
        <div className="articles-search-bar">
          <input
            type="text"
            className="articles-search-input"
            placeholder={`Search ${activeTopic ? activeTopic.title : 'all research'}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button className="articles-search-clear" onClick={() => setSearchQuery('')}>✕</button>
          )}
        </div>

        <div className="research-tag-row" aria-label="Filter by tag">
          {allTags.map((tag) => (
            <button
              key={tag}
              className={`research-tag-chip ${tag === activeTag ? 'research-tag-chip-active' : ''}`}
              aria-pressed={tag === activeTag}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="research-filters" role="tablist" aria-label="Research topics">
          <button
            role="tab"
            aria-selected={!activeTopic && !activeTag && !q}
            className={`article-filter-tag ${!activeTopic && !activeTag && !q ? 'article-filter-tag-active' : ''}`}
            onClick={() => { setActiveTag(null); setSearchQuery(''); setFilter(null); }}
          >
            All <span className="research-filter-count">{totalCount}</span>
          </button>
          {researchTopics.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={activeTopic?.id === t.id}
              className={`article-filter-tag ${activeTopic?.id === t.id ? 'article-filter-tag-active' : ''}`}
              onClick={() => setFilter(t.id)}
            >
              {t.title} <span className="research-filter-count">{countFor(t.id)}</span>
            </button>
          ))}
        </div>

      </div>

      <div className="research-split">
        {/* Left: the list */}
        <div className="research-list-pane">
          {activeTag && (
            <p className="research-active-filter">
              Tagged <strong>{activeTag}</strong>
              <button className="research-clear-filter" onClick={() => setActiveTag(null)}>✕ clear</button>
            </p>
          )}

          {groups.length === 0 && (
            <p className="no-articles research-empty">
              {q || activeTag ? 'Nothing matches.' : 'Nothing here yet. Check back soon!'}
            </p>
          )}

          {groups.map((g) => (
            <div key={g.topic.id} className="research-list-group">
              <h3 className="research-list-heading">{g.topic.title}</h3>
              <div className="articles-grid research-list-items">
                {g.articles.map((a) => (
                  <React.Fragment key={a.slug}>
                    <div
                      data-card={a.slug}
                      className={`article-card research-card ${openSlug === a.slug ? 'article-card-active' : ''}`}
                      onClick={() => selectArticle(a)}
                    >
                      <span className="research-kind">
                        Article · {a.date}{readTime(a.slug)}{narrow && (openSlug === a.slug ? ' ▴' : ' ▾')}
                      </span>
                      <h3 className="article-card-title">{a.title}</h3>
                      <p className="article-card-summary">{a.summary}</p>
                      {renderTags(a.tags)}
                    </div>
                    {narrow && openSlug === a.slug && inlineReader(a.title)}
                  </React.Fragment>
                ))}
                {g.projects.map((p) => (
                  <React.Fragment key={p.id}>
                    <div
                      data-card={`p${p.id}`}
                      className={`article-card research-card ${openProjectId === p.id ? 'article-card-active' : ''}`}
                      onClick={() => selectProject(p)}
                    >
                      <span className="research-kind">
                        Project{narrow && (openProjectId === p.id ? ' ▴' : ' ▾')}
                      </span>
                      <h3 className="article-card-title">{p.title}</h3>
                      <p className="article-card-summary">{p.description}</p>
                      {renderTags(p.tags)}
                    </div>
                    {narrow && openProjectId === p.id && inlineReader(p.title)}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Right: what's open */}
        {!narrow && (
          <div className="research-reader-pane" ref={readerRef}>
            {reader}
          </div>
        )}
      </div>
    </div>
  );
};

function App() {

    const [selectedProject, setSelectedProject] = useState(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [page, setPage] = useState(() => pageFromHash(window.location.hash));

    const toggleSidebar = () => setSidebarOpen((prev) => !prev);

    // Browser tab title follows the page.
    useEffect(() => {
      const label = PAGES.find((p) => p.id === page)?.label;
      document.title = page === 'home' || !label ? "Claudia's Portfolio" : `${label} · Claudia's Portfolio`;
    }, [page]);

    // Follow the URL hash: switch page, then scroll to the named section or the top.
    useEffect(() => {
      let prevPage = pageFromHash(window.location.hash);
      const scrollForHash = (pageChanged) => {
        const section = sectionFromHash(window.location.hash);
        if (section) {
          // Wait for the page to render before looking for the section.
          setTimeout(() => document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' }), 100);
        } else if (pageChanged) {
          window.scrollTo({ top: 0 });
        }
      };
      const onHashChange = () => {
        const next = pageFromHash(window.location.hash);
        const changed = next !== prevPage;
        prevPage = next;
        setPage(next);
        scrollForHash(changed);
      };
      window.addEventListener('hashchange', onHashChange);
      scrollForHash(false);
      return () => window.removeEventListener('hashchange', onHashChange);
    }, []);

    const deployments = [
      {
        id: 1,
        title: 'A Task Scheduler (2026) - This one\'s live!',
        description: 'A lightweight task management system designed for flexible, low-friction planning.',
        details: [
          {
            topic: 'Problem & Approach',
            points: [
              'Designed to address rigidity and clutter in traditional task management tools by separating task capture from scheduling.',
              'Built a clean, fast, and responsive interface focused on minimizing friction in daily planning workflows.',
            ],
          },
          {
            topic: 'Key Features',
            points: [
              'Introduced passive scheduling: users can collect tasks first and organize them later.',
              'Enabled snoozing and deferred scheduling to support flexible planning.',
              'Customizable themes to enhance usability and personalization.',
            ],
          },
          {
            topic: 'Technical Decisions',
            points: [
              'Used Flutter for cross-platform consistency and fast UI performance.',
              'Leveraged Firebase for real-time data storage and authentication.',
            ],
          },
          {
            topic: 'Takeaways',
            points: [
              'User experience design is as critical as technical implementation.',
              'Flexible workflows significantly improve usability and adoption.',
            ],
          },
          
        ],

        links: [
          { topic: 'Try it out', label: 'GoalDen', url: 'https://task-scheduler-ff2aa.web.app/' },
        ],
      },
      {
        id: 2,
        title: 'Book Recommender System (2026) - This one\'s also live!',
        description: 'A personalized book tracking and recommendation system designed to evolve into a learning-based recommender.',
        details: [
          {
            topic: 'Problem & Approach',
            points: [
              'Designed to explore personalized recommendation systems by combining user preferences with external book metadata.',
              'Built a system that first focuses on structured data collection (user ratings, reviews, and reading behavior) before introducing recommendation logic.',
            ],
          },
          {
            topic: 'Data & Integration',
            points: [
              'Integrated multiple external APIs (Open Library and Google Books) to fetch book metadata.',
              'Implemented a "richness score" to dynamically select the most complete and informative data source per query.',
            ],
          },
          {
            topic: 'Current Features',
            points: [
              'Users can log books, add comments, and rate them using a star-based system.',
              'Structured user interaction data is stored to support future recommendation modeling.',
              'Includes a dedicated recommendations section designed for upcoming model integration.',
            ],
          },
          {
            topic: 'Next Steps (Modeling)',
            points: [
              'Planned implementation of recommendation algorithms (collaborative filtering / ranking-based approaches).',
              'Exploring reinforcement learning or bandit-based methods for adaptive, user-specific recommendations.',
              'Focus on balancing exploration vs. exploitation in recommendation quality.',
            ],
          },
          {
            topic: 'Takeaways',
            points: [
              'High-quality recommendation systems depend heavily on well-structured user interaction data.',
              'Combining multiple data sources requires careful tradeoffs in completeness vs. consistency.',
            ],
          },
        ],
        links: [
          { topic: 'Try it out', label: 'The Lantern Library', url: 'https://book-recommender-cc980.web.app/' },
        ],
      },
    
    ];
  
    // Research projects, shown under their topic in the Research section.
    // Live apps / demos go in `deployments` instead.
    const projects = [
      {
        id: 3,
        topic: 'llm',
        tags: ['NLP', 'BERT', 'Interpretability'],
        title: 'Decoding MBTI Personality Types from Written Text (2024)',
        description: 'BERT-based system for personality classification from user-generated text.',
        media: '/files/MBTI.jpg',
        caption: 'Model Architecture',
        details: [
          {
            topic: 'Problem',
            points: [
              'Personality classification from text is inherently subjective and prone to bias due to overlapping linguistic patterns.',
            ],
          },
          {
            topic: 'Approach',
            points: [
              'Developed a BERT-based classification pipeline with a linear head for MBTI prediction.',
              'Leveraged contextual embeddings to capture nuanced personality-indicative language.',
            ],
          },
          {
            topic: 'Key Decisions',
            points: [
              'Used Integrated Gradients to interpret token-level importance and improve transparency.',
              'Focused on explainability to identify bias and unreliable predictions.',
            ],
          },
          {
            topic: 'Challenges',
            points: [
              'High overlap in language across personality classes.',
              'Dataset bias and subjectivity affecting model reliability.',
            ],
          },
          {
            topic: 'Takeaways',
            points: [
              'Interpretability is essential in subjective NLP tasks.',
              'High model confidence does not always imply meaningful classification.',
            ],
          },
          {
            topic: 'Tech Stack',
            points: ['Python · BERT · Integrated Gradients · NLP'],
          },
        ],
      },
    
      {
        id: 4,
        topic: 'ml',
        tags: ['Time Series', 'Forecasting', 'LSTM'],
        title: 'Ethereum Price Forecasting (2024)',
        description: 'Comparative study of statistical and deep learning models for time-series forecasting.',
        media: '/files/ethereum.png',
        caption: 'LSTM Model Performance',
        details: [
          {
            topic: 'Problem',
            points: [
              'Cryptocurrency prices exhibit high volatility and non-stationarity, making accurate forecasting challenging.',
            ],
          },
          {
            topic: 'Approach',
            points: [
              'Benchmarked traditional statistical models (ARIMA, moving averages) against LSTM-based deep learning models.',
              'Performed exploratory data analysis to understand trends and noise patterns.',
            ],
          },
          {
            topic: 'Key Decisions',
            points: [
              'Used classical models as baselines for comparison.',
              'Adopted LSTM to capture temporal dependencies and nonlinear relationships.',
            ],
          },
          {
            topic: 'Results',
            points: [
              'LSTM showed better adaptability to nonlinear trends compared to statistical methods.',
              'Highlighted limitations of traditional models under volatile conditions.',
            ],
          },
          {
            topic: 'Challenges',
            points: [
              'Noisy and irregular market behavior.',
              'Difficulty generalizing across time horizons.',
            ],
          },
          {
            topic: 'Takeaways',
            points: [
              'Model performance depends heavily on data stability.',
              'Deep learning is more suitable for highly dynamic time-series data.',
            ],
          },
          {
            topic: 'Tech Stack',
            points: ['Python · Pandas · Matplotlib · ARIMA · LSTM'],
          },
        ],
      },
    
      {
        id: 5,
        topic: 'llm',
        tags: ['NLP', 'BERT', 'Information Retrieval'],
        title: 'A Search Engine for Computer Science Papers (2023)',
        description: 'Hybrid search engine combining semantic and keyword-based retrieval.',
        media: '/files/SearchEngine.mov',
        caption: 'Search Engine Demo',
        details: [
          {
            topic: 'Problem',
            points: [
              'Traditional keyword-based search fails to capture semantic intent in academic queries.',
            ],
          },
          {
            topic: 'Approach',
            points: [
              'Built a hybrid system combining Elasticsearch (syntactic search) with BERT-based semantic retrieval.',
              'Scraped arXiv data to create a custom searchable dataset.',
            ],
          },
          {
            topic: 'Key Decisions',
            points: [
              'Used clustering to reduce search space and improve query latency.',
              'Combined cosine similarity with embeddings for semantic ranking.',
              'Maintained dual retrieval pipelines for speed and accuracy.',
            ],
          },
          {
            topic: 'Results',
            points: [
              'Reduced search runtime by ~50% using clustering-based indexing.',
              'Improved relevance for abstract and ambiguous queries.',
            ],
          },
          {
            topic: 'Challenges',
            points: [
              'Balancing semantic accuracy with system performance.',
              'Managing embedding computation overhead.',
            ],
          },
          {
            topic: 'Takeaways',
            points: [
              'Hybrid retrieval systems outperform single-method approaches.',
              'Indexing strategy significantly impacts performance.',
            ],
          },
          {
            topic: 'Tech Stack',
            points: ['Python · FastAPI · Elasticsearch · BERT · Clustering · JavaScript · Node.js'],
          },
        ],
      },
    
      {
        id: 6,
        topic: 'ml',
        tags: ['Computer Vision', 'CNN', 'Healthcare'],
        title: 'Ensemble Deep Learning for Diabetic Retinopathy Detection (2023)',
        description: 'Ensemble CNN approach for robust medical image classification.',
        media: '/files/CNN-1.png',
        caption: 'Model Architecture',
        details: [
          {
            topic: 'Problem',
            points: [
              'Medical image classification is challenging due to class imbalance and variability in image quality.',
            ],
          },
          {
            topic: 'Approach',
            points: [
              'Built an ensemble of fine-tuned CNN models using transfer learning.',
              'Leveraged multiple architectures to improve robustness.',
            ],
          },
          {
            topic: 'Key Decisions',
            points: [
              'Used pre-trained models to compensate for limited labeled data.',
              'Combined model outputs to reduce bias and variance.',
            ],
          },
          {
            topic: 'Results',
            points: [
              'Improved classification robustness compared to single-model approaches.',
              'Enhanced generalization across diverse retinal images.',
            ],
          },
          {
            topic: 'Challenges',
            points: [
              'Class imbalance in dataset.',
              'Variability in image resolution and quality.',
            ],
          },
          {
            topic: 'Takeaways',
            points: [
              'Ensemble methods significantly improve reliability in healthcare AI.',
              'Transfer learning is essential for domain-specific tasks with limited data.',
            ],
          },
          {
            topic: 'Tech Stack',
            points: ['Python · CNNs · OpenCV · Transfer Learning'],
          },
        ],
      },
    ];


    const timelineData = [
      {
        year: 'Oct 2025',
        title: 'Started working as a Backend Software Engineer - AI, at Stephen Avenue Marketing',
        type: 'Work Experience',
        details: ['Led the design and development of an ERCOT RTM forecasting system, using 100+ market signals with pipeline reproducibility and consistent model training and evaluation.',
          'Developed a feature selection framework combining correlation analysis, SNR, and R2, reducing noisy inputs and improving model stability and predictive performance.',
          'Automated model evaluation workflows, reducing manual analysis time by 50% and standardizing performance tracking.',
          'Implemented reward-based optimization strategies and reinforcement learning approaches for decision modeling, increasing performance by 22%.'
        ]
    },
        {
            year: 'Jan 2025',
            title: 'Started working as an AI Data Specialist at Outlier AI',
            type: 'Work Experience',
            details: ['Served as a Computer Science and language expert, building upon high-quality post training datasets with an emphasis on Supervised Fine Tuning and Reinforcement Learning from Human Feedback(RLHF) for next generation LLMs.',
              'Curated and evaluated data for multimodal, conversational, and Q&A LLMs to support robust AI development.',
              'Reviewed prompts and model outputs to ensure alignment with legal, ethical, and safety guidelines in line with responsible AI practices across 10+ distinct use cases.'
            ],
        },
        {
            year: 'Jan 2025',
            title: 'Completed M.Sc Computer Science (AI + Thesis Stream)',
            type: 'Education',
            details: ['University of Windsor (Sept 2023 - Jan 2025)'],
        },
        {
            year: 'Sept 2023',
            title: 'Started Research Assistantship + Thesis Work',
            type: 'Work Experience',
            details: [
                'Improved LLM code generation performance by instruction-tuning CodeLlama models with QLoRA and PEFT, reducing compute costs from ~$4000 to $15 and training time from ~1351 hours to 5 hours by optimizing only 0.37% of model parameters.',                
                'Created synthetic datasets using Evol-Instruct to enhance model performance.',
                'Developed and iteratively refined prompt engineering techniques, increasing code generation success rates on complex tasks.',
                'Achieved a 6.7% pass@1 improvement on HumanEval and a 7.1% improvement on MBPP benchmarks after fine-tunin',
                'Reduced failed test cases due to unterminated code lines by 97.3%, significantly enhancing code output reliability.'
            ],
        },
        {
            year: 'Sept 2023',
            title: 'Started Graduate Assistantship',
            type: 'Work Experience',
            details: [
                'Managed 20+ teams as a Graduate Assistant for the Internship Project course (COMP8967), bridging academia with business.',
                'Facilitated project management, team dynamics, and communication between students and industry partners.',
                'Provided mentorship and support to students, enhancing their project management skills and industry readiness.',
            ],
        },
        {
            year: 'Apr 2021',
            title: 'Joined as a Data Scientist at Sulekha',
            type: 'Work Experience',
            details: [
                'Improved search query understanding by developing a BERT-based context prediction model, increasing accuracy by 25%, deployed on AWS EC2 with data in MongoDB for production use.',
                'Automated repetitive tasks, including API-driven application development, testing, and SQL query execution, reducing manual effort by approximately 60%.',                
                'Reduced training data curation time by over 70% and streamlined failure case identification by developing scalable hierarchical clustering algorithms for large-scale text datasets.',
                'Developed scalable RAG (Retrieval Augmented Generation) pipelines for multiple client chatbots by setting up dedicated Pinecone vector databases and integrating LangChain and OpenAI APIs, enabling customized conversational AI for each client.',
                'Developed a churn prediction model leveraging audio data, achieving over 70% accuracy, helping in targeted retention efforts.'
            ],
        },
        {
            year: 'Apr 2021',
            title: 'Started Internship as Data Analyst Intern at Sulekha',
            type: 'Work Experience',
            details: [
                'Performed Natural Language Processing for retrieving important data from audio files through STT (Speech-To-Text) and language models for efficient decision making.',
                'Worked with the AWS Transcribe service, Python, and the Microsoft SQL server management tool.'
            ],
        },
        // {
        //     year: 'May 2021',
        //     title: 'Completed B.E Computer Science',
        //     type: 'Education',
        //     details: ['KCG College of Technology, Anna University (2017-2021)'],
        // },
        {
            year: 'Apr 2021',
            title: 'Completed B.E Research Project: Customer Behaviour Analysis',
            type: 'Thesis',
            details: [
                'Led a team of 3 for this project that involved feature engineering and analysis of customer data to predict the probability of reorder of previously purchased products.',
                'Implemented a customized bundle recommendation system based on the predictions.',
                'Worked with Apache Spark, Apache H2O, and MongoDB Atlas.'
            ],
        }
    ];

    
    const handleProjectClick = (project) => {
        // If the clicked project is already selected, set it to null to close
        if (selectedProject && selectedProject.id === project.id) {
          setSelectedProject(null);
        } else {
          setSelectedProject(project);
        }
      };
    
    // const scrollToSection = (sectionId) => {
    //     document.getElementById(sectionId).scrollIntoView({ behavior: 'smooth' });
    //   };

    
  return (
    <div className="app-container">
        
        {/* Sidebar */}
      {/*<div className="sidebar">
        <ul>
          <li onClick={() => scrollToSection('summary-section')}>Summary</li>
          <li onClick={() => scrollToSection('timeline-section')}>Timeline</li>
          <li onClick={() => scrollToSection('projects-section')}>Projects</li>
          <li onClick={() => scrollToSection('publications-section')}>Publications</li>
          <li onClick={() => scrollToSection('contact-section')}>Contact Me!</li>
        </ul>
      </div>*/}

       {/* Floating Menu Button */}
       {!sidebarOpen && <SidebarToggleButton onClick={toggleSidebar} />}

{/* Sidebar Drawer */}
<Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
<BackToTop />


      {/* Hero: full size on Home, compact on the other pages */}
      <div className={`hero-section ${page === 'home' ? '' : 'hero-compact'}`}>
        <div className="text-center p-8 space-y-6">
          <motion.h1
            key={page}
            className="text-6xl font-bold mb-4"
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            {HERO[page].title}
          </motion.h1>
          <motion.p
            key={`${page}-tagline`}
            className="text-xl mb-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 1 }}
          >
            {HERO[page].tagline}
          </motion.p>
        </div>
      </div>

      <PageNav current={page} />

      {page === 'home' && (
        <div className="page-column home-page">
      {/* Summary Section */}
      <section id="summary-section" className="about-me bg-white text-white p-8 rounded-lg shadow-lg mt-10">
        <h2 className="text-xl mb-8 text-white">Professional Summary</h2>
        <p className="text-xl mb-8">  
        I'm an Applied Machine Learning Scientist with experience building and fine-tuning models across LLMs, forecasting systems, and reinforcement
learning settings. I have a proven track record of designing scalable training pipelines, evaluating model reasoning and predictive performance,
and deploying data-driven systems in production environments. I'm pretty skilled in bridging research and engineering. I like implementing research papers, my own ideas, and setting up automations for research processes wherever possible.</p>
      </section>

            {/* Timeline Section */}
            <section id="timeline-section" className="timeline bg-white text-black p-8 rounded-lg shadow-lg mt-10">
            <h2 className="timeline-titletile ">How I got here (click to expand)</h2>
            <Timeline timelineData={timelineData} />
            </section>

            {/* Contact Details Section */}
             <section id = "contact-section" className="publications bg-white text-black p-8 rounded-lg shadow-lg mt-10">
                <h2 className = "timeline-titletile bg-white text-black p-8 rounded-lg shadow-lg mt-10 center-align-h1">Contact Me!</h2>
                
                <ul className = "contacts-list">
                    <li className = "contact-item">
                        <h3 className="text-xl"><FontAwesomeIcon icon={faGoogle} className="text-2xl mr-2" /> Email: <a href="mailto:claudiarichardxx@gmail.com" className="contact-link" target="_blank" rel="noopener noreferrer">claudiarichardxx@gmail.com</a>
                        </h3>
                        
                    </li>
                    <li className="contact-item">
                    <h3 className="text-xl"><FontAwesomeIcon icon={faGithub} className="text-2xl mr-2" /> GitHub: <a href="https://github.com/claudiarichardxx" className="contact-link" target="_blank" rel="noopener noreferrer">github.com/claudiarichardxx</a></h3>                    
                    </li>
                    
                    <li className="contact-item">
                    <h3 className="text-xl"><FontAwesomeIcon icon={faLinkedin} className="text-2xl mr-2" /> LinkedIn: <a href="https://www.linkedin.com/in/claudia-lois-richard-9099371bb/" className="contact-link" target="_blank" rel="noopener noreferrer">linkedin.com/in/claudia-lois-richard-9099371bb/</a></h3>                    
                    </li>

                </ul>
            </section>
        </div>
      )}

      {page === 'research' && (
        <div className="page-column research-page">
      {/* Research Section: topics -> articles + research projects */}
      <section id="research-section" className="articles-section bg-white text-black p-8 rounded-lg shadow-lg mt-10">
        {/* old anchors kept so existing #articles-section / #projects-section links still land here */}
        <span id="articles-section" />
        <span id="projects-section" />
        <h2 className="timeline-titletile bg-white text-black p-8 rounded-lg shadow-lg mt-10 center-align-h1">Things I've been researching</h2>
        <Research projects={projects} />
      </section>

            {/* Publications Section */}
            <section id="publications-section" className="publications bg-white text-black p-8 rounded-lg shadow-lg mt-10">
                <h2 className="timeline-titletile bg-white text-black p-8 rounded-lg shadow-lg mt-10 center-align-h1">These are published</h2>
                <ul className="publications-list">
                    <li className="publication-item">
                        <h3 className="publication-abstract">
                            <a href="https://uwindsor.scholaris.ca/items/73a6e3a6-de2d-4f2f-903f-fa2c648859f3" target="_blank" rel="noopener noreferrer" className="publication-link">
                            The Fine-Tuning Effect: A Study on Instruction Tuning for Code Generation ~ Richard Davidson, Claudia Lois, "The Fine-Tuning Effect: A Study on Instruction Tuning for Code Generation" (2025). Electronic Theses and Dissertations. 9662.
                            </a>
                        </h3>
                        <Abstract>
Instruction tuning enhances language models by fine-tuning them on instruction-output pairs, particularly improving performance in code generation tasks. Models like OctoCoder and Wavecoder have shown significant gains in pass@k metrics. However, instruction tuning is resource-intensive and often inaccessible for users with limited computational power. Additionally, many existing datasets are too simplistic, hindering performance on complex tasks. In this research, we introduce a new Leetcode dataset featuring complex problems and Python implementations to improve instruction tuning. We fine-tune the CodeLlama model using this dataset and explore two fine-tuning methods: Instruction Tuning, which focuses on generated code tokens, and Instruction Modelling, which considers both instruction and code tokens for better context awareness. We also use Llama 3 in the Evol-Instruct method to generate additional instructions, avoiding closed-source models like GPT. Additionally, we investigate the impact of different LoRA ranks in Instruction Tuning and present a detailed analysis of failure cases on the HumanEval dataset. To address the high resource demands, we employ parameter-efficient techniques like LoRA (Low-Rank Adaptation) and qLoRA, which reduce model weights to 4-bit precision. Our evaluation, using the HumanEval and MBPP datasets, with pass@k as the primary metric, demonstrates a scalable, resource-efficient approach to instruction tuning for code generation.
</Abstract>
                    </li>
                    <li className="publication-item">
                        <h3 className="publication-abstract">
                            <a href="https://ieeexplore.ieee.org/document/9841183" target="_blank" rel="noopener noreferrer" className="publication-link">
                            Effective Behavioural Analysis using Polystore Data Catalog and Intelligent Learning ~ 2021 International Conference on Simulation, Automation & Smart Manufacturing (SASM)
                            </a>
                        </h3>
                        <Abstract>
This paper aims to design and implement an application usage behaviour analytics system to produce dynamic bundles personalized to each customer. A H2O Deep Learning model was first built to predict the list of products that are most likely to be reordered by each customer, on the basis of which bundle combinations were framed. The model was found to have an accuracy score of 83.04, a precision score of 84.7 and a recall score of 96.31. The products comprising each customer’s bundle were determined by a 3:1 ratio of products that the customer is most expected to purchase to the products that are less popular. This implementation starts with building a data lineage and catalog from multiple data sources with persistent data collected from transactions and product catalogs which was then used to identify, model, analyze behavioral patterns and collect insights in order to build the prediction model. This method of recommendation attempts to solve the cold-start effect of new products and to eliminate the popularity bias in bundle recommendation systems by producing personalized dynamic bundles in such a way that it improves the sales of unpopular products while also contributing to overall customer satisfaction. The technical stack that was used for implementing this idea includes Apache Spark, Mongodb Atlas and Apache H2O.
</Abstract>

                    </li>
                    {/* Add more publications as needed */}
                </ul>
            </section>
        </div>
      )}

      {page === 'projects' && (
          <div className="page-column projects-page">
            <section id="live-deployments-section" className="projects-section bg-white text-black p-6 rounded-lg shadow-lg mt-10" style={{ position: 'relative', marginLeft: 'auto', marginRight: 'auto' }}>
            <h1 className = "timeline-titletile bg-white text-black p-8 rounded-lg shadow-lg mt-10 center-align-h1">Things I've built (and you can try)</h1>
            {/* Projects List */}
            <div className="live-deployments-list">
            <div className="flex flex-col space-y-4 w-full items-center">
                {deployments.map((deployment) => (
            <div key={deployment.id} className="w-full max-w-lg box-border mb-4">
                {/* Render the Project Card */}
                <motion.div
    className="project-card bg-gray-100 p-8 rounded-lg shadow-md cursor-pointer w-full"
    whileHover={{ scale: 1.02 }}
    onClick={() => handleProjectClick(deployment)}
  >
    <h3 className="project-card-title">{deployment.title}</h3>
    <p className="project-card-description">{deployment.description}</p>
    <div className="project-card-actions">
      {deployment.links?.[0] && (
        <a
          className="project-card-try"
          href={deployment.links[0].url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
        >
          {deployment.links[0].topic || 'Open'}: {deployment.links[0].label} ↗
        </a>
      )}
      <span className="project-card-more">
        {selectedProject?.id === deployment.id ? 'Hide details ▴' : 'Details ▾'}
      </span>
    </div>
  </motion.div>

  {selectedProject && selectedProject.id === deployment.id && (
    <ProjectDetails project={deployment} />
  )}

                
            </div>
        ))}
    </div>
            </div>
</section>
          </div>
      )}

            </div>
    );
};


export default App;