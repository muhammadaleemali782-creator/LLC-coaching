import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Edit3,
  Undo2,
  Redo2,
  Save,
  Check,
  MoveUp,
  MoveDown,
  Layers,
  X,
  Eye,
  Image as ImageIcon,
  Type,
  Palette,
  Upload,
  Link2,
  Loader2,
  RotateCcw,
  ArrowUp,
  Trash2
} from 'lucide-react';

import { VisualOverrideItem } from '../../types';
import { compressImageFile } from '../../utils/imageCompressor';

export const DEFAULT_SECTION_ORDER = [
  'hero',
  'about',
  'methodology',
  'ad_top',
  'courses',
  'batches',
  'guarantee',
  'what_we_do',
  'ad_middle',
  'study-material',
  'syllabus',
  'videos',
  'reviews',
  'instagram',
  'gallery',
  'app_download',
  'admission',
  'faq',
  'contact'
];

export const SECTION_LABELS: Record<string, string> = {
  hero: 'Photo Slider & Quick Links Portal (Top)',
  about: 'About Institute & Managing Director Card',
  methodology: 'Mission & Pedagogy (What We Do)',
  ad_top: 'Top Offer Banner',
  courses: 'Coaching Courses Grid',
  batches: 'High-Impact Live Batches',
  guarantee: 'Pedagogy, Trust & Rainbow Learning Arch',
  what_we_do: 'Features & Benefits',
  ad_middle: 'Middle Sponsored Banner',
  'study-material': 'Study Vault & PDFs',
  syllabus: 'Syllabus Tracker',
  videos: 'YouTube Lectures',
  reviews: 'Student Comments & Testimonials',
  instagram: 'Instagram Reels & Posts',
  gallery: 'Campus Life & Lab Gallery',
  app_download: 'Mobile App Download Banner',
  admission: 'Admission Inquiry Form',
  faq: 'Frequently Asked Questions',
  contact: 'Contact & Map Location'
};

export const DEFAULT_HEADER_ORDER = [
  'top-bar',
  'brand-header',
  'navbar',
  'notice-ticker'
];

export const HEADER_LABELS: Record<string, string> = {
  'top-bar': 'Top Helpline & Announcement Bar (BATCH 2026-27)',
  'brand-header': 'Institutional Bilingual Brand Header (L.C.C. & Seal)',
  'navbar': 'Campus Portal Navbar & Menu Links',
  'notice-ticker': 'Live Alert Marquee Ticker (L.C.C. LIVE ALERT)'
};

export const DEFAULT_HERO_COLUMNS_ORDER = [
  'quick-links',
  'slider',
  'leadership'
];

export const HERO_COLUMNS_LABELS: Record<string, string> = {
  'quick-links': 'Quick Links Box (Left Card)',
  'slider': 'Main Photo Slider Showcase (Center Box)',
  'leadership': 'Director & Leadership Spotlight (Right Card)'
};

export const rgbToHex = (rgb: string): string => {
  if (!rgb || rgb === 'transparent' || rgb === 'rgba(0, 0, 0, 0)') return '';
  if (rgb.startsWith('#')) return rgb;
  const match = rgb.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return '';
  const r = parseInt(match[1]).toString(16).padStart(2, '0');
  const g = parseInt(match[2]).toString(16).padStart(2, '0');
  const b = parseInt(match[3]).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`;
};

export const getOwnBgColor = (el: HTMLElement): string => {
  const comp = window.getComputedStyle(el);
  if (!comp.backgroundColor || comp.backgroundColor === 'transparent' || comp.backgroundColor === 'rgba(0, 0, 0, 0)') {
    return '';
  }
  return rgbToHex(comp.backgroundColor);
};

export const getEffectiveBgColor = (el: HTMLElement): string => {
  let curr: HTMLElement | null = el;
  while (curr && curr !== document.body && curr !== document.documentElement) {
    const hex = getOwnBgColor(curr);
    if (hex) return hex;
    curr = curr.parentElement;
  }
  return '#ffffff';
};

export const getEffectiveTextColor = (el: HTMLElement): string => {
  let curr: HTMLElement | null = el;
  while (curr && curr !== document.body && curr !== document.documentElement) {
    const comp = window.getComputedStyle(curr);
    const hex = rgbToHex(comp.color);
    if (hex && comp.color !== 'transparent' && comp.color !== 'rgba(0, 0, 0, 0)') {
      return hex;
    }
    curr = curr.parentElement;
  }
  return '#0f172a';
};

// Finds the cleanest editable text leaf inside a component (preserves SVG icons in buttons/badges)
const findEditableTextLeaf = (el: HTMLElement): HTMLElement | null => {
  const textLen = (node: HTMLElement) => (node.innerText || '').trim().length;
  if (el.children.length === 0 && textLen(el) > 0 && textLen(el) < 600) {
    return el;
  }
  // Check single non-SVG leaf element or first leaf span/text tag inside buttons/headings
  const candidates = Array.from(el.querySelectorAll('span, strong, b, small, h1, h2, h3, h4, h5, h6, p'))
    .filter((child): child is HTMLElement => {
      const h = child as HTMLElement;
      return h.children.length === 0 && textLen(h) > 0 && textLen(h) < 500;
    });
  if (candidates.length === 1) return candidates[0];
  // Check direct text node inside element containing an SVG icon
  const hasOnlyTextAndIcons = Array.from(el.children).every(c => c.tagName.toLowerCase() === 'svg');
  if (hasOnlyTextAndIcons && textLen(el) > 0) return el;
  return null;
};

const readTextLeaf = (el: HTMLElement): string => {
  const textNodes = Array.from(el.childNodes).filter(n => n.nodeType === Node.TEXT_NODE);
  if (el.children.length > 0 && textNodes.length > 0) {
    return textNodes.map(n => n.textContent || '').join(' ').trim() || el.innerText.trim();
  }
  return el.innerText?.trim() || '';
};

const writeTextLeaf = (el: HTMLElement, nextText: string) => {
  if (el.children.length === 0) {
    if (el.innerText !== nextText) el.innerText = nextText;
    return;
  }
  // Preserve SVG icons / child badges by replacing direct text node
  const textNode = Array.from(el.childNodes).find(n => n.nodeType === Node.TEXT_NODE && (n.textContent || '').trim().length > 0);
  if (textNode) {
    if (textNode.textContent !== nextText) textNode.textContent = nextText;
  } else {
    const leaf = findEditableTextLeaf(el);
    if (leaf && leaf !== el && leaf.innerText !== nextText) {
      leaf.innerText = nextText;
    }
  }
};

export const getElementFriendlyInfo = (el: HTMLElement): { name: string; subtitle: string; targetEl: HTMLElement } => {
  // Normalize SVG icon clicks up to enclosing button/link/container
  const baseEl: HTMLElement = (el.closest('svg') ? (el.closest('button, a, div, span, li') as HTMLElement || el) : el);

  if (baseEl.tagName === 'IMG') {
    const img = baseEl as HTMLImageElement;
    return {
      name: 'Photo / Image',
      subtitle: img.alt || 'Website Graphic / Photo',
      targetEl: img
    };
  }

  // Exact text elements (even inside buttons, headers, cards, links) stay individually editable
  if (['H1', 'H2', 'H3', 'H4', 'H5', 'H6'].includes(baseEl.tagName)) {
    return {
      name: `${baseEl.tagName} Heading`,
      subtitle: baseEl.innerText.trim().slice(0, 42) || 'Heading',
      targetEl: baseEl
    };
  }

  if (['P', 'SPAN', 'LABEL', 'STRONG', 'SMALL', 'B', 'LI', 'TD', 'TH'].includes(baseEl.tagName) && baseEl.children.length === 0) {
    return {
      name: baseEl.closest('button') ? 'Button Label' : baseEl.closest('a') ? 'Link Text' : 'Text / Badge',
      subtitle: baseEl.innerText.trim().slice(0, 42) || 'Text Content',
      targetEl: baseEl
    };
  }

  if (baseEl.tagName === 'BUTTON' || baseEl.closest('button')) {
    const btn = (baseEl.tagName === 'BUTTON' ? baseEl : baseEl.closest('button')) as HTMLElement;
    const txt = btn.innerText.trim();
    return {
      name: txt ? `Button: "${txt.slice(0, 26)}"` : 'Action Button',
      subtitle: btn.id ? `#${btn.id}` : 'Interactive Button',
      targetEl: btn
    };
  }

  if (baseEl.tagName === 'A' || baseEl.closest('a')) {
    const a = (baseEl.tagName === 'A' ? baseEl : baseEl.closest('a')) as HTMLElement;
    const txt = a.innerText.trim();
    return {
      name: txt ? `Link: "${txt.slice(0, 26)}"` : 'Navigation Link',
      subtitle: a.getAttribute('href') || 'Hyperlink',
      targetEl: a
    };
  }

  // Known named containers when the container background itself is clicked
  const knownContainers: Array<[string, string, string]> = [
    ['#header-main-navbar', 'Campus Portal Navbar', 'Navigation Strip'],
    ['#header-top-bar', 'Top Helpline Strip', 'Batch Announcement Bar'],
    ['#header-brand-banner', 'Brand Header Banner', 'Logo & Title Area'],
    ['#header-notice-ticker', 'Live Notice Ticker', 'Breaking Alerts Bar'],
    ['#hero-quick-links-box', 'Quick Links Box', 'Hero Navigation Card'],
    ['#hero-leadership-box', 'Leadership Spotlight Card', 'Director Showcase Box'],
    ['#hero-slider-box', 'Main Photo Slider', 'Hero Slider Box']
  ];
  for (const [idSel, title, sub] of knownContainers) {
    const match = baseEl.closest(idSel) as HTMLElement | null;
    if (match && match === baseEl) {
      return { name: title, subtitle: sub, targetEl: match };
    }
  }

  const section = baseEl.closest('section');
  return {
    name: baseEl.id ? `#${baseEl.id}` : `${baseEl.tagName.toUpperCase()} Component Box`,
    subtitle: (section?.id ? `${section.id} • ` : '') + (baseEl.innerText.trim().slice(0, 32) || 'Container / Card'),
    targetEl: baseEl
  };
};

export const getDomPath = (el: HTMLElement): string => {
  if (el.id) return `#${el.id}`;
  const path: string[] = [];
  let current: HTMLElement | null = el;
  while (current && current.nodeType === Node.ELEMENT_NODE && current !== document.body && current !== document.documentElement) {
    let selector = current.tagName.toLowerCase();
    if (current.id) {
      selector += `#${current.id}`;
      path.unshift(selector);
      break;
    } else {
      let sibling = current;
      let nth = 1;
      while (sibling.previousElementSibling) {
        sibling = sibling.previousElementSibling as HTMLElement;
        if (sibling.tagName === current.tagName) nth++;
      }
      selector += `:nth-of-type(${nth})`;
    }
    path.unshift(selector);
    current = current.parentElement;
  }
  return path.join(' > ');
};

const clearElementInlineOverrides = (el: HTMLElement) => {
  el.style.removeProperty('background-color');
  el.style.removeProperty('background-image');
  el.style.removeProperty('background-size');
  el.style.removeProperty('background-position');
  el.style.removeProperty('color');
  el.classList.remove('visual-override-skeleton', 'visual-override-ready');
};

export const applyVisualOverrides = (
  overrides?: Record<string, VisualOverrideItem | any>,
  options?: { hydrating?: boolean }
) => {
  if (!overrides || typeof overrides !== 'object') return;
  const hydrating = Boolean(options?.hydrating);

  Object.values(overrides).forEach((item: any) => {
    if (!item) return;

    let targetEl: HTMLElement | null = null;
    if (item.selector) {
      try {
        targetEl = document.querySelector(item.selector);
      } catch (e) {}
    }

    if (!targetEl && item.originalValue) {
      if (item.type === 'image') {
        const imgs = document.querySelectorAll('img');
        for (const img of Array.from(imgs)) {
          if (img.src === item.originalValue || img.getAttribute('src') === item.originalValue) {
            targetEl = img;
            break;
          }
        }
      } else {
        const elements = document.querySelectorAll('h1, h2, h3, h4, h5, h6, p, span, a, button, li');
        for (const el of Array.from(elements)) {
          const htmlEl = el as HTMLElement;
          if (htmlEl.textContent?.trim() === item.originalValue.trim()) {
            targetEl = htmlEl;
            break;
          }
        }
      }
    }

    if (!targetEl) return;

    if (hydrating) {
      targetEl.classList.add('visual-override-skeleton');
      targetEl.classList.remove('visual-override-ready');
    } else if (targetEl.classList.contains('visual-override-skeleton')) {
      targetEl.classList.remove('visual-override-skeleton');
      targetEl.classList.add('visual-override-ready');
    }

    if (item.type === 'image' && item.value) {
      const img = targetEl as HTMLImageElement;
      if (img.src !== item.value) img.src = item.value;
    } else if (item.value) {
      writeTextLeaf(targetEl, item.value);
    }

    // Handle both new separate backgroundImage and legacy `url(...)` mistakenly saved in backgroundColor
    const bgImgVal = item.backgroundImage || (typeof item.backgroundColor === 'string' && item.backgroundColor.startsWith('url(') ? item.backgroundColor : '');
    if (bgImgVal) {
      const formatted = bgImgVal.startsWith('url(') ? bgImgVal : `url(${bgImgVal})`;
      if (targetEl.style.backgroundImage !== formatted) {
        targetEl.style.backgroundImage = formatted;
        targetEl.style.backgroundSize = 'cover';
        targetEl.style.backgroundPosition = 'center';
      }
    } else if (item.backgroundColor && !String(item.backgroundColor).startsWith('url(')) {
      if (targetEl.style.backgroundColor !== item.backgroundColor) {
        targetEl.style.backgroundColor = item.backgroundColor;
      }
    }

    if (item.textColor && targetEl.style.color !== item.textColor) {
      targetEl.style.color = item.textColor;
    }

    if (item.linkUrl) {
      const linkEl = targetEl.tagName === 'A' ? (targetEl as HTMLAnchorElement) : (targetEl.closest('a') as HTMLAnchorElement | null);
      if (linkEl && linkEl.getAttribute('href') !== item.linkUrl) {
        linkEl.setAttribute('href', item.linkUrl);
        if (item.linkUrl.startsWith('http')) {
          linkEl.setAttribute('target', '_blank');
          linkEl.setAttribute('rel', 'noopener noreferrer');
        }
      }
    }
  });
};

interface HistorySnapshot {
  websiteSettings: any;
  courses: any[];
  timestamp: string;
  actionDescription: string;
}

interface ClickedTargetState {
  type: 'text' | 'image' | 'element';
  friendlyName: string;
  friendlySubtitle: string;
  originalValue: string;
  newValue: string;
  originalBgColor: string;
  newBgColor: string;
  bgColorChanged: boolean;
  originalBgImage: string;
  newBgImage: string;
  originalTextColor: string;
  newTextColor: string;
  textColorChanged: boolean;
  originalLink: string;
  newLink: string;
  elementRef: HTMLElement | null;
  textLeafRef: HTMLElement | null;
  tagName: string;
}

export const LiveVisualEditor: React.FC = () => {
  const {
    isAdminAuthenticated,
    websiteSettings,
    updateWebsiteSettings,
    courses,
    showToast
  } = useApp();

  const [isEditorActive, setIsEditorActive] = useState<boolean>(false);
  const [hoveredLabel, setHoveredLabel] = useState<string>('');
  const [isReorderModalOpen, setIsReorderModalOpen] = useState<boolean>(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [clickedTarget, setClickedTarget] = useState<ClickedTargetState | null>(null);

  const [historyStack, setHistoryStack] = useState<HistorySnapshot[]>([]);
  const [historyPointer, setHistoryPointer] = useState<number>(-1);
  const [reorderTab, setReorderTab] = useState<'header' | 'hero' | 'sections' | 'overrides'>('header');

  const [headerOrder, setHeaderOrder] = useState<string[]>(() =>
    websiteSettings.headerOrder?.length ? websiteSettings.headerOrder : DEFAULT_HEADER_ORDER
  );
  const [heroColumnsOrder, setHeroColumnsOrder] = useState<string[]>(() =>
    websiteSettings.heroColumnsOrder?.length ? websiteSettings.heroColumnsOrder : DEFAULT_HERO_COLUMNS_ORDER
  );
  const [sectionOrder, setSectionOrder] = useState<string[]>(() =>
    websiteSettings.sectionOrder?.length ? websiteSettings.sectionOrder : DEFAULT_SECTION_ORDER
  );

  useEffect(() => {
    if (websiteSettings.headerOrder?.length) setHeaderOrder(websiteSettings.headerOrder);
  }, [websiteSettings.headerOrder]);

  useEffect(() => {
    if (websiteSettings.heroColumnsOrder?.length) setHeroColumnsOrder(websiteSettings.heroColumnsOrder);
  }, [websiteSettings.heroColumnsOrder]);

  useEffect(() => {
    if (websiteSettings.sectionOrder?.length) setSectionOrder(websiteSettings.sectionOrder);
  }, [websiteSettings.sectionOrder]);

  useEffect(() => {
    if (isAdminAuthenticated && historyStack.length === 0) {
      setHistoryStack([
        {
          websiteSettings: { ...websiteSettings },
          courses: [...courses],
          timestamp: new Date().toLocaleTimeString(),
          actionDescription: 'Initial Website State'
        }
      ]);
      setHistoryPointer(0);
    }
  }, [isAdminAuthenticated, websiteSettings, courses, historyStack.length]);

  const openEditorForElement = (el: HTMLElement) => {
    const friendlyInfo = getElementFriendlyInfo(el);
    const effectiveEl = friendlyInfo.targetEl;
    const ownBg = getOwnBgColor(effectiveEl);
    const previewBg = ownBg || getEffectiveBgColor(effectiveEl);
    const currentTextColor = getEffectiveTextColor(effectiveEl);
    const currentBgImg = effectiveEl.style.backgroundImage || '';

    const linkEl = effectiveEl.tagName === 'A'
      ? (effectiveEl as HTMLAnchorElement)
      : (effectiveEl.closest('a') as HTMLAnchorElement | null);
    const currentLink = linkEl ? (linkEl.getAttribute('href') || '') : '';

    if (effectiveEl.tagName === 'IMG') {
      const img = effectiveEl as HTMLImageElement;
      setClickedTarget({
        type: 'image',
        friendlyName: friendlyInfo.name,
        friendlySubtitle: friendlyInfo.subtitle,
        originalValue: img.src,
        newValue: img.src,
        originalBgColor: ownBg,
        newBgColor: previewBg,
        bgColorChanged: false,
        originalBgImage: currentBgImg,
        newBgImage: currentBgImg,
        originalTextColor: currentTextColor,
        newTextColor: currentTextColor,
        textColorChanged: false,
        originalLink: currentLink,
        newLink: currentLink,
        elementRef: img,
        textLeafRef: null,
        tagName: 'IMG'
      });
      return;
    }

    const leaf = findEditableTextLeaf(effectiveEl);
    const textContent = leaf ? readTextLeaf(leaf) : '';
    const isText = Boolean(leaf && textContent.length > 0 && textContent.length < 600);

    setClickedTarget({
      type: isText ? 'text' : 'element',
      friendlyName: friendlyInfo.name,
      friendlySubtitle: friendlyInfo.subtitle,
      originalValue: isText ? textContent : '',
      newValue: isText ? textContent : '',
      originalBgColor: ownBg,
      newBgColor: previewBg,
      bgColorChanged: false,
      originalBgImage: currentBgImg,
      newBgImage: currentBgImg,
      originalTextColor: currentTextColor,
      newTextColor: currentTextColor,
      textColorChanged: false,
      originalLink: currentLink,
      newLink: currentLink,
      elementRef: effectiveEl,
      textLeafRef: leaf,
      tagName: effectiveEl.tagName
    });
  };

  // Global Hover & Point-Click Interceptor covering every component
  useEffect(() => {
    if (!isAdminAuthenticated || !isEditorActive) {
      document.body.classList.remove('visual-editor-mode-active');
      setHoveredLabel('');
      return;
    }

    document.body.classList.add('visual-editor-mode-active');

    const isEditorUI = (target: HTMLElement) =>
      Boolean(
        target.closest('#visual-editor-dock') ||
        target.closest('#visual-editor-modal') ||
        target.closest('#smart-bot-dialog') ||
        target.closest('#btn-floating-smart-bot')
      );

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target || isEditorUI(target)) return;
      const info = getElementFriendlyInfo(target);
      setHoveredLabel(info.name);
    };

    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target || isEditorUI(target)) return;

      e.preventDefault();
      e.stopPropagation();
      openEditorForElement(target);
    };

    document.addEventListener('mouseover', handleMouseOver, true);
    document.addEventListener('click', handleGlobalClick, true);

    return () => {
      document.removeEventListener('mouseover', handleMouseOver, true);
      document.removeEventListener('click', handleGlobalClick, true);
      document.body.classList.remove('visual-editor-mode-active');
    };
  }, [isAdminAuthenticated, isEditorActive]);

  const updateBgColor = (color: string) => {
    if (!clickedTarget || !clickedTarget.elementRef) return;
    try {
      clickedTarget.elementRef.style.backgroundColor = color;
    } catch {}
    setClickedTarget({ ...clickedTarget, newBgColor: color, bgColorChanged: true });
  };

  const updateBgImage = (urlOrEmpty: string) => {
    if (!clickedTarget || !clickedTarget.elementRef) return;
    const formatted = urlOrEmpty ? (urlOrEmpty.startsWith('url(') ? urlOrEmpty : `url(${urlOrEmpty})`) : '';
    try {
      if (formatted) {
        clickedTarget.elementRef.style.backgroundImage = formatted;
        clickedTarget.elementRef.style.backgroundSize = 'cover';
        clickedTarget.elementRef.style.backgroundPosition = 'center';
      } else {
        clickedTarget.elementRef.style.removeProperty('background-image');
      }
    } catch {}
    setClickedTarget({ ...clickedTarget, newBgImage: formatted });
  };

  const updateTextColor = (color: string) => {
    if (!clickedTarget || !clickedTarget.elementRef) return;
    try {
      clickedTarget.elementRef.style.color = color;
    } catch {}
    setClickedTarget({ ...clickedTarget, newTextColor: color, textColorChanged: true });
  };

  const updateContentValue = (val: string) => {
    if (!clickedTarget || !clickedTarget.elementRef) return;
    try {
      if (clickedTarget.type === 'image') {
        (clickedTarget.elementRef as HTMLImageElement).src = val;
      } else if (clickedTarget.type === 'text') {
        writeTextLeaf(clickedTarget.textLeafRef || clickedTarget.elementRef, val);
      }
    } catch {}
    setClickedTarget({ ...clickedTarget, newValue: val });
  };

  const updateLinkValue = (url: string) => {
    if (!clickedTarget || !clickedTarget.elementRef) return;
    try {
      const linkEl = clickedTarget.elementRef.tagName === 'A'
        ? (clickedTarget.elementRef as HTMLAnchorElement)
        : (clickedTarget.elementRef.closest('a') as HTMLAnchorElement | null);
      if (linkEl) linkEl.setAttribute('href', url);
    } catch {}
    setClickedTarget({ ...clickedTarget, newLink: url });
  };

  const handleCancelEdit = () => {
    if (clickedTarget && clickedTarget.elementRef) {
      try {
        if (clickedTarget.originalBgColor) clickedTarget.elementRef.style.backgroundColor = clickedTarget.originalBgColor;
        else clickedTarget.elementRef.style.removeProperty('background-color');

        if (clickedTarget.originalBgImage) clickedTarget.elementRef.style.backgroundImage = clickedTarget.originalBgImage;
        else clickedTarget.elementRef.style.removeProperty('background-image');

        if (clickedTarget.textColorChanged) clickedTarget.elementRef.style.color = clickedTarget.originalTextColor;

        if (clickedTarget.type === 'image') {
          (clickedTarget.elementRef as HTMLImageElement).src = clickedTarget.originalValue;
        } else if (clickedTarget.type === 'text') {
          writeTextLeaf(clickedTarget.textLeafRef || clickedTarget.elementRef, clickedTarget.originalValue);
        }

        const linkEl = clickedTarget.elementRef.tagName === 'A'
          ? (clickedTarget.elementRef as HTMLAnchorElement)
          : (clickedTarget.elementRef.closest('a') as HTMLAnchorElement | null);
        if (linkEl) linkEl.setAttribute('href', clickedTarget.originalLink || '#');
      } catch {}
    }
    setClickedTarget(null);
  };

  // Step up to parent card / section when editing container layout/background
  const handleSelectParent = () => {
    if (!clickedTarget?.elementRef?.parentElement) return;
    const parent = clickedTarget.elementRef.parentElement;
    if (parent === document.body || parent === document.documentElement) return;
    handleCancelEdit();
    openEditorForElement(parent);
  };

  if (!isAdminAuthenticated) return null;

  const pushSnapshot = (newSettings: any, newCourses: any[], actionDesc: string) => {
    const nextSnapshot: HistorySnapshot = {
      websiteSettings: { ...newSettings },
      courses: [...newCourses],
      timestamp: new Date().toLocaleTimeString(),
      actionDescription: actionDesc
    };
    const newStack = historyStack.slice(0, historyPointer + 1);
    newStack.push(nextSnapshot);
    setHistoryStack(newStack);
    setHistoryPointer(newStack.length - 1);
    setHasUnsavedChanges(true);
  };

  const handleUndo = async () => {
    if (historyPointer > 0) {
      const prevPointer = historyPointer - 1;
      const targetSnapshot = historyStack[prevPointer];
      await updateWebsiteSettings(targetSnapshot.websiteSettings);
      applyVisualOverrides(targetSnapshot.websiteSettings?.visualOverrides || {});
      setHistoryPointer(prevPointer);
      showToast(`Time Machine: Reverted to "${targetSnapshot.actionDescription}"`, 'info');
    }
  };

  const handleRedo = async () => {
    if (historyPointer < historyStack.length - 1) {
      const nextPointer = historyPointer + 1;
      const targetSnapshot = historyStack[nextPointer];
      await updateWebsiteSettings(targetSnapshot.websiteSettings);
      applyVisualOverrides(targetSnapshot.websiteSettings?.visualOverrides || {});
      setHistoryPointer(nextPointer);
      showToast(`Time Machine: Restored "${targetSnapshot.actionDescription}"`, 'info');
    }
  };

  // Save Point & Click Edit permanently to MongoDB + LocalStorage + DOM
  const handleApplyClickEdit = async (exitAfterSave = false) => {
    if (!clickedTarget || !clickedTarget.elementRef) return;

    const targetEl = clickedTarget.elementRef;
    const targetOverrideEl = (clickedTarget.type === 'text' && clickedTarget.textLeafRef && clickedTarget.textLeafRef !== targetEl && !clickedTarget.bgColorChanged && !clickedTarget.newBgImage && !clickedTarget.textColorChanged)
      ? clickedTarget.textLeafRef
      : targetEl;

    const rawSelector = getDomPath(targetOverrideEl);
    const safeKey = rawSelector.replace(/\./g, '_');
    const existing = (websiteSettings.visualOverrides || {})[safeKey] || (websiteSettings.visualOverrides || {})[rawSelector] || {};

    const newOverride: VisualOverrideItem = {
      selector: rawSelector,
      type: clickedTarget.type,
      originalValue: existing.originalValue || clickedTarget.originalValue,
      ...(clickedTarget.newValue ? { value: clickedTarget.newValue } : {}),
      ...(clickedTarget.bgColorChanged ? { backgroundColor: clickedTarget.newBgColor } : existing.backgroundColor && !String(existing.backgroundColor).startsWith('url(') ? { backgroundColor: existing.backgroundColor } : {}),
      ...(clickedTarget.newBgImage ? { backgroundImage: clickedTarget.newBgImage } : {}),
      ...(clickedTarget.textColorChanged ? { textColor: clickedTarget.newTextColor } : existing.textColor ? { textColor: existing.textColor } : {}),
      ...(clickedTarget.newLink ? { linkUrl: clickedTarget.newLink } : existing.linkUrl ? { linkUrl: existing.linkUrl } : {})
    };

    const nextOverrides: Record<string, VisualOverrideItem> = {
      ...(websiteSettings.visualOverrides || {})
    };
    if (safeKey !== rawSelector && nextOverrides[rawSelector]) {
      delete nextOverrides[rawSelector];
    }
    nextOverrides[safeKey] = newOverride;

    const { _id, __v, ...cleanBaseSettings } = websiteSettings as any;
    const updatedSettings: any = {
      ...cleanBaseSettings,
      visualOverrides: nextOverrides
    };

    if (clickedTarget.type === 'text' && clickedTarget.newValue) {
      const val = clickedTarget.newValue.trim();
      const orig = clickedTarget.originalValue.trim();
      const isDirector = targetEl.closest('#hero-leadership-box') ||
                         targetEl.closest('#about-section') ||
                         orig === websiteSettings.directorName?.trim();

      if (isDirector && (orig.toLowerCase().includes('aman') || orig === websiteSettings.directorName?.trim())) {
        updatedSettings.directorName = val;
      }
      if (orig === websiteSettings.instituteName?.trim()) updatedSettings.instituteName = val;
      if (orig === websiteSettings.contactPhone?.trim()) updatedSettings.contactPhone = val;
      if (orig === websiteSettings.contactEmail?.trim()) updatedSettings.contactEmail = val;
      if (orig === websiteSettings.contactAddress?.trim()) updatedSettings.contactAddress = val;
      if (orig === websiteSettings.emergencyAlertText?.trim()) updatedSettings.emergencyAlertText = val;
      if (orig === websiteSettings.heroBadgeText?.trim()) updatedSettings.heroBadgeText = val;
      if (orig === websiteSettings.instituteTagline?.trim()) updatedSettings.instituteTagline = val;
    } else if (clickedTarget.type === 'image') {
      const alt = (targetEl.getAttribute('alt') || '').toLowerCase();
      const isDirector = targetEl.closest('#hero-leadership-box') || targetEl.closest('#about-section') || alt.includes('director') || alt.includes('founder');
      const isLogo = targetEl.closest('#header-brand-banner') || targetEl.closest('#header-main-navbar') || alt.includes('logo');
      const isHeroPoster = targetEl.closest('#hero-poster-banner') || alt.includes('poster') || alt.includes('banner');
      if (isDirector) updatedSettings.directorPhotoUrl = clickedTarget.newValue;
      else if (isLogo) updatedSettings.logoUrl = clickedTarget.newValue;
      else if (isHeroPoster) updatedSettings.heroPosterUrl = clickedTarget.newValue;
    }

    setIsSaving(true);
    targetOverrideEl.classList.add('visual-override-skeleton');
    const savedOk = await updateWebsiteSettings(updatedSettings);
    applyVisualOverrides(nextOverrides, { hydrating: false });
    targetOverrideEl.classList.remove('visual-override-skeleton');
    setIsSaving(false);

    if (savedOk) {
      pushSnapshot(updatedSettings, courses, `Updated ${clickedTarget.friendlyName}`);
      setHasUnsavedChanges(false);
      setClickedTarget(null);
      if (exitAfterSave) setIsEditorActive(false);
    }
  };

  const handleResetSingleOverride = async (key: string, selector: string) => {
    const nextOverrides = { ...(websiteSettings.visualOverrides || {}) };
    const oldItem = nextOverrides[key];
    delete nextOverrides[key];

    try {
      const domEl = document.querySelector(selector) as HTMLElement | null;
      if (domEl) {
        clearElementInlineOverrides(domEl);
        if (oldItem?.originalValue) {
          if (oldItem.type === 'image') (domEl as HTMLImageElement).src = oldItem.originalValue;
          else if (oldItem.type === 'text') writeTextLeaf(domEl, oldItem.originalValue);
        }
      }
    } catch {}

    const { _id, __v, ...cleanBase } = websiteSettings as any;
    const ok = await updateWebsiteSettings({ ...cleanBase, visualOverrides: nextOverrides });
    if (ok && clickedTarget && getDomPath(clickedTarget.elementRef!) === selector) {
      setClickedTarget(null);
    }
  };

  const handleClearAllOverrides = async () => {
    const existing = websiteSettings.visualOverrides || {};
    Object.values(existing).forEach((item: any) => {
      if (!item?.selector) return;
      try {
        const el = document.querySelector(item.selector) as HTMLElement | null;
        if (el) {
          clearElementInlineOverrides(el);
          if (item.originalValue) {
            if (item.type === 'image') (el as HTMLImageElement).src = item.originalValue;
            else if (item.type === 'text') writeTextLeaf(el, item.originalValue);
          }
        }
      } catch {}
    });
    const { _id, __v, ...cleanBase } = websiteSettings as any;
    await updateWebsiteSettings({ ...cleanBase, visualOverrides: {} });
    setHasUnsavedChanges(false);
  };

  const reorderAndSave = async (
    key: 'headerOrder' | 'heroColumnsOrder' | 'sectionOrder',
    nextArr: string[],
    label: string
  ) => {
    if (key === 'headerOrder') setHeaderOrder(nextArr);
    else if (key === 'heroColumnsOrder') setHeroColumnsOrder(nextArr);
    else setSectionOrder(nextArr);

    const { _id, __v, ...cleanBase } = websiteSettings as any;
    const nextSettings = { ...cleanBase, [key]: nextArr };
    await updateWebsiteSettings(nextSettings);
    pushSnapshot(nextSettings, courses, label);
  };

  const moveItem = (arr: string[], idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= arr.length) return null;
    const copy = [...arr];
    const tmp = copy[targetIdx];
    copy[targetIdx] = copy[idx];
    copy[idx] = tmp;
    return copy;
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    const { _id, __v, ...cleanBase } = websiteSettings as any;
    const ok = await updateWebsiteSettings(cleanBase);
    setIsSaving(false);
    if (ok) {
      setHasUnsavedChanges(false);
    }
  };

  const overrideEntries = Object.entries(websiteSettings.visualOverrides || {});
  const COLOR_SWATCHES = [
    '#002147', '#0066FF', '#0f172a', '#1e293b', '#dc2626',
    '#ea580c', '#f59e0b', '#16a34a', '#059669', '#7c3aed',
    '#ffffff', '#f8fafc', '#f1f5f9', '#94a3b8', '#000000'
  ];

  const currentClickedSelector = clickedTarget?.elementRef
    ? getDomPath(
        clickedTarget.type === 'text' && clickedTarget.textLeafRef && clickedTarget.textLeafRef !== clickedTarget.elementRef && !clickedTarget.bgColorChanged && !clickedTarget.newBgImage && !clickedTarget.textColorChanged
          ? clickedTarget.textLeafRef
          : clickedTarget.elementRef
      )
    : '';
  const currentClickedKey = currentClickedSelector ? currentClickedSelector.replace(/\./g, '_') : '';
  const hasExistingOverride = Boolean(currentClickedKey && (websiteSettings.visualOverrides || {})[currentClickedKey]);

  return (
    <>
      <style>{`
        .visual-editor-mode-active * {
          cursor: crosshair !important;
        }
        .visual-editor-mode-active section *:hover,
        .visual-editor-mode-active header *:hover,
        .visual-editor-mode-active footer *:hover,
        .visual-editor-mode-active [id^="header-"]:hover,
        .visual-editor-mode-active [id^="hero-"]:hover {
          outline: 2px dashed #f59e0b !important;
          outline-offset: 2px !important;
        }
        .visual-editor-mode-active #visual-editor-dock,
        .visual-editor-mode-active #visual-editor-dock *,
        .visual-editor-mode-active #visual-editor-modal,
        .visual-editor-mode-active #visual-editor-modal * {
          outline: none !important;
          cursor: auto !important;
        }
      `}</style>

      {/* Live Target Hover Indicator Pill when Point & Click is ON */}
      {isEditorActive && !clickedTarget && hoveredLabel && (
        <div
          id="visual-editor-hover-badge"
          className="fixed bottom-32 sm:bottom-20 right-4 z-50 px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-[11px] font-black shadow-lg pointer-events-none max-w-[260px] truncate border border-amber-300"
        >
          Click to edit: {hoveredLabel}
        </div>
      )}

      {/* Floating Visual Editor Dock */}
      <div
        id="visual-editor-dock"
        className="fixed bottom-20 sm:bottom-6 right-4 z-50 flex items-center gap-2 bg-slate-950/95 text-white p-2 sm:p-2.5 rounded-full border border-slate-700 shadow-2xl backdrop-blur-xl animate-in slide-in-from-bottom-5"
      >
        <button
          id="btn-toggle-visual-editor"
          type="button"
          onClick={() => {
            const next = !isEditorActive;
            setIsEditorActive(next);
            if (!next) setClickedTarget(null);
            showToast(
              next
                ? 'Point & Click ON — click ANY text, button, card, image or header component to customize!'
                : 'Visual Editor closed cleanly.',
              next ? 'success' : 'info'
            );
          }}
          className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
            isEditorActive
              ? 'bg-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300 animate-pulse'
              : 'bg-[#0066FF] text-white hover:bg-blue-600'
          }`}
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{isEditorActive ? 'Point & Click ON (Done)' : 'Visual Editor'}</span>
          <span className="sm:hidden">{isEditorActive ? 'Done' : 'Edit'}</span>
        </button>

        {isEditorActive && (
          <>
            <button
              type="button"
              id="btn-visual-editor-manage"
              onClick={() => setIsReorderModalOpen(true)}
              className="px-2.5 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-bold"
              title="Reorder Sections & Manage Customized Components"
            >
              <Layers className="w-4 h-4 text-purple-400" />
              {overrideEntries.length > 0 && (
                <span className="bg-purple-500 text-white text-[9px] font-black px-1.5 rounded-full">
                  {overrideEntries.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleUndo}
              disabled={historyPointer <= 0}
              className={`p-2 rounded-full transition-colors cursor-pointer ${
                historyPointer > 0 ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-900 text-slate-600 cursor-not-allowed'
              }`}
              title="Undo"
            >
              <Undo2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleRedo}
              disabled={historyPointer >= historyStack.length - 1}
              className={`p-2 rounded-full transition-colors cursor-pointer ${
                historyPointer < historyStack.length - 1 ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-900 text-slate-600 cursor-not-allowed'
              }`}
              title="Redo"
            >
              <Redo2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={handleSaveAll}
              className={`px-3 py-1.5 rounded-full text-xs font-black uppercase flex items-center gap-1 cursor-pointer transition-all ${
                hasUnsavedChanges ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-md' : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
              title="Sync All Settings to Cloud"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">Save</span>
            </button>
          </>
        )}
      </div>

      {/* Point & Click Interactive Modal */}
      {clickedTarget && (
        <div
          id="visual-editor-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
        >
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-slate-950 rounded-3xl border border-slate-800 p-6 text-white space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {clickedTarget.type === 'image' ? (
                  <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center shrink-0">
                    <ImageIcon className="w-4 h-4 text-purple-400" />
                  </div>
                ) : clickedTarget.type === 'text' ? (
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0">
                    <Type className="w-4 h-4 text-amber-400" />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center shrink-0">
                    <Palette className="w-4 h-4 text-blue-400" />
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-white tracking-wide truncate">
                    {clickedTarget.friendlyName}
                  </h3>
                  <span className="text-[11px] text-slate-400 font-medium block truncate">
                    {clickedTarget.friendlySubtitle}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {clickedTarget.elementRef?.parentElement && clickedTarget.elementRef.parentElement !== document.body && (
                  <button
                    type="button"
                    onClick={handleSelectParent}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                    title="Select enclosing parent box/card"
                  >
                    <ArrowUp className="w-3 h-3" />
                    <span>Parent</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition-colors"
                  title="Cancel & Revert"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {clickedTarget.type === 'image' ? (
              <div className="space-y-3">
                <div className="h-40 rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 flex items-center justify-center">
                  <img
                    src={clickedTarget.newValue}
                    alt="Preview"
                    className="w-full h-full object-cover"
                    onError={(e: any) => {
                      e.target.src = 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80';
                    }}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400 block mb-1">Image URL</label>
                  <input
                    id="visual-editor-image-input"
                    type="text"
                    value={clickedTarget.newValue}
                    onChange={e => updateContentValue(e.target.value)}
                    placeholder="https://... or upload image below"
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#0066FF]"
                  />
                </div>
                <div>
                  <input
                    type="file"
                    id="live-editor-img-upload"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const compressed = await compressImageFile(file, 900, 0.82);
                        updateContentValue(compressed);
                      } catch (err: any) {
                        showToast(err.message || 'Failed to process image', 'error');
                      }
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => document.getElementById('live-editor-img-upload')?.click()}
                    className="w-full py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
                  >
                    <Upload className="w-4 h-4 text-amber-300" />
                    <span>Upload Photo From Device (Auto-Compressed)</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {clickedTarget.type === 'text' && (
                  <div>
                    <label className="text-[11px] font-bold text-slate-400 block mb-1">Edit Text Content</label>
                    <textarea
                      id="visual-editor-text-input"
                      rows={3}
                      value={clickedTarget.newValue}
                      onChange={e => updateContentValue(e.target.value)}
                      className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase text-blue-400">
                <Link2 className="w-4 h-4" />
                <span>Link / Click Redirect URL (Optional)</span>
              </div>
              <input
                type="text"
                value={clickedTarget.newLink || ''}
                onChange={e => updateLinkValue(e.target.value)}
                placeholder="/courses, #admission-section, or https://wa.me/..."
                className="w-full px-3.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-[#0066FF]"
              />
            </div>

            {clickedTarget.type !== 'image' && (
              <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase text-purple-400">
                    <Upload className="w-4 h-4" />
                    <span>Background Photo</span>
                  </div>
                  {clickedTarget.newBgImage && (
                    <button
                      type="button"
                      onClick={() => updateBgImage('')}
                      className="text-[10px] font-bold text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
                <input
                  type="file"
                  id="live-editor-bg-upload"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const compressed = await compressImageFile(file, 900, 0.82);
                      updateBgImage(compressed);
                    } catch (err: any) {
                      showToast(err.message || 'Failed to process image', 'error');
                    }
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => document.getElementById('live-editor-bg-upload')?.click()}
                  className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors border border-slate-700"
                >
                  <Upload className="w-3.5 h-3.5 text-purple-400" />
                  <span>Upload Background Image</span>
                </button>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase text-amber-400">
                <Palette className="w-4 h-4" />
                <span>Colors &amp; Live Preview</span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold text-slate-300">Background Color</label>
                  {clickedTarget.bgColorChanged && (
                    <button
                      type="button"
                      onClick={() => {
                        if (clickedTarget.elementRef) clickedTarget.elementRef.style.removeProperty('background-color');
                        setClickedTarget({ ...clickedTarget, newBgColor: clickedTarget.originalBgColor || '#ffffff', bgColorChanged: false });
                      }}
                      className="text-[10px] font-bold text-slate-400 hover:text-white cursor-pointer"
                    >
                      Clear BG
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <input
                    id="visual-editor-bg-color"
                    type="color"
                    value={clickedTarget.newBgColor?.startsWith('#') ? clickedTarget.newBgColor : '#0B3B95'}
                    onChange={e => updateBgColor(e.target.value)}
                    className="w-9 h-9 rounded-lg border border-slate-700 cursor-pointer bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={clickedTarget.newBgColor}
                    onChange={e => updateBgColor(e.target.value)}
                    placeholder="#0B3B95"
                    className="w-28 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg font-mono text-xs text-white uppercase focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {COLOR_SWATCHES.map(color => (
                    <button
                      key={`bg-${color}`}
                      type="button"
                      onClick={() => updateBgColor(color)}
                      style={{ backgroundColor: color }}
                      className={`w-5 h-5 rounded-full border border-slate-600 transition-transform hover:scale-125 cursor-pointer ${
                        clickedTarget.bgColorChanged && clickedTarget.newBgColor.toLowerCase() === color.toLowerCase() ? 'ring-2 ring-amber-400 scale-110' : ''
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold text-slate-300">Text / Font Color</label>
                  {clickedTarget.textColorChanged && (
                    <button
                      type="button"
                      onClick={() => {
                        if (clickedTarget.elementRef) clickedTarget.elementRef.style.removeProperty('color');
                        setClickedTarget({ ...clickedTarget, newTextColor: clickedTarget.originalTextColor, textColorChanged: false });
                      }}
                      className="text-[10px] font-bold text-slate-400 hover:text-white cursor-pointer"
                    >
                      Clear Text Color
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <input
                    id="visual-editor-text-color"
                    type="color"
                    value={clickedTarget.newTextColor?.startsWith('#') ? clickedTarget.newTextColor : '#ffffff'}
                    onChange={e => updateTextColor(e.target.value)}
                    className="w-9 h-9 rounded-lg border border-slate-700 cursor-pointer bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={clickedTarget.newTextColor}
                    onChange={e => updateTextColor(e.target.value)}
                    placeholder="#ffffff"
                    className="w-28 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg font-mono text-xs text-white uppercase focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {COLOR_SWATCHES.map(color => (
                    <button
                      key={`text-${color}`}
                      type="button"
                      onClick={() => updateTextColor(color)}
                      style={{ backgroundColor: color }}
                      className={`w-5 h-5 rounded-full border border-slate-600 transition-transform hover:scale-125 cursor-pointer ${
                        clickedTarget.textColorChanged && clickedTarget.newTextColor.toLowerCase() === color.toLowerCase() ? 'ring-2 ring-amber-400 scale-110' : ''
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl border border-blue-500/30 bg-blue-950/20 space-y-2">
                <span className="flex items-center gap-1.5 text-xs font-black text-amber-400 uppercase tracking-wider">
                  <Eye className="w-4 h-4" /> Live Preview
                </span>
                <div
                  className="p-4 rounded-xl border border-slate-700 shadow-md flex flex-col items-center justify-center text-center min-h-[54px]"
                  style={{
                    backgroundColor: clickedTarget.newBgColor || '#0B3B95',
                    backgroundImage: clickedTarget.newBgImage || undefined,
                    backgroundSize: 'cover',
                    color: clickedTarget.newTextColor || '#ffffff'
                  }}
                >
                  {clickedTarget.type === 'image' ? (
                    <img src={clickedTarget.newValue} alt="Preview" className="w-16 h-16 rounded-lg object-cover border border-amber-400" />
                  ) : (
                    <span className="font-extrabold text-sm">
                      {clickedTarget.type === 'text' ? (clickedTarget.newValue || clickedTarget.originalValue) : clickedTarget.friendlyName}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
              {hasExistingOverride ? (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleResetSingleOverride(currentClickedKey, currentClickedSelector)}
                  className="px-3 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Default</span>
                </button>
              ) : <div />}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleCancelEdit}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-apply-visual-change"
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleApplyClickEdit(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#0066FF] hover:bg-blue-600 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>{isSaving ? 'Saving...' : 'Save Permanently'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Level Reshuffle / Reorder & Customized Items Modal */}
      {isReorderModalOpen && (
        <div
          id="visual-editor-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
        >
          <div className="relative w-full max-w-xl bg-slate-950 rounded-3xl border border-slate-800 p-6 text-white space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-purple-400" />
                <h3 className="text-sm font-black uppercase">Layout Order &amp; Saved Edits</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsReorderModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1.5 bg-slate-900 p-1 rounded-2xl border border-slate-800">
              {[
                ['header', 'Header'],
                ['hero', 'Hero Cols'],
                ['sections', 'Sections'],
                ['overrides', `Saved (${overrideEntries.length})`]
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setReorderTab(id as any)}
                  className={`py-2 rounded-xl text-[11px] font-black uppercase transition-all cursor-pointer ${
                    reorderTab === id ? 'bg-[#0066FF] text-white shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {reorderTab === 'header' && (
              <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                {headerOrder.map((h, idx) => (
                  <div key={h} className="p-3 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{idx + 1}. {HEADER_LABELS[h] || h}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          const next = moveItem(headerOrder, idx, -1);
                          if (next) reorderAndSave('headerOrder', next, `Moved ${h} up`);
                        }}
                        className={`p-1.5 rounded-lg ${idx === 0 ? 'text-slate-700' : 'text-slate-300 hover:bg-slate-800 cursor-pointer'}`}
                      >
                        <MoveUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === headerOrder.length - 1}
                        onClick={() => {
                          const next = moveItem(headerOrder, idx, 1);
                          if (next) reorderAndSave('headerOrder', next, `Moved ${h} down`);
                        }}
                        className={`p-1.5 rounded-lg ${idx === headerOrder.length - 1 ? 'text-slate-700' : 'text-slate-300 hover:bg-slate-800 cursor-pointer'}`}
                      >
                        <MoveDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {reorderTab === 'hero' && (
              <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                {heroColumnsOrder.map((col, idx) => (
                  <div key={col} className="p-3 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{idx + 1}. {HERO_COLUMNS_LABELS[col] || col}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          const next = moveItem(heroColumnsOrder, idx, -1);
                          if (next) reorderAndSave('heroColumnsOrder', next, `Moved ${col} left`);
                        }}
                        className={`p-1.5 rounded-lg ${idx === 0 ? 'text-slate-700' : 'text-slate-300 hover:bg-slate-800 cursor-pointer'}`}
                      >
                        <MoveUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === heroColumnsOrder.length - 1}
                        onClick={() => {
                          const next = moveItem(heroColumnsOrder, idx, 1);
                          if (next) reorderAndSave('heroColumnsOrder', next, `Moved ${col} right`);
                        }}
                        className={`p-1.5 rounded-lg ${idx === heroColumnsOrder.length - 1 ? 'text-slate-700' : 'text-slate-300 hover:bg-slate-800 cursor-pointer'}`}
                      >
                        <MoveDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {reorderTab === 'sections' && (
              <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                {sectionOrder.map((sec, idx) => (
                  <div key={sec} className="p-3 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{idx + 1}. {SECTION_LABELS[sec] || sec}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          const next = moveItem(sectionOrder, idx, -1);
                          if (next) reorderAndSave('sectionOrder', next, `Moved ${sec} up`);
                        }}
                        className={`p-1.5 rounded-lg ${idx === 0 ? 'text-slate-700' : 'text-slate-300 hover:bg-slate-800 cursor-pointer'}`}
                      >
                        <MoveUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === sectionOrder.length - 1}
                        onClick={() => {
                          const next = moveItem(sectionOrder, idx, 1);
                          if (next) reorderAndSave('sectionOrder', next, `Moved ${sec} down`);
                        }}
                        className={`p-1.5 rounded-lg ${idx === sectionOrder.length - 1 ? 'text-slate-700' : 'text-slate-300 hover:bg-slate-800 cursor-pointer'}`}
                      >
                        <MoveDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {reorderTab === 'overrides' && (
              <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                {overrideEntries.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">No custom component overrides saved yet.</p>
                ) : (
                  <>
                    <div className="flex justify-end pb-1">
                      <button
                        type="button"
                        onClick={handleClearAllOverrides}
                        className="text-xs font-bold text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Reset All Customized Components</span>
                      </button>
                    </div>
                    {overrideEntries.map(([key, ov]) => (
                      <div key={key} className="p-3 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {ov.value ? `"${ov.value.slice(0, 45)}"` : ov.selector}
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono truncate">{ov.selector}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleResetSingleOverride(key, ov.selector)}
                          className="p-1.5 rounded-lg bg-rose-950/70 text-rose-300 hover:bg-rose-900 shrink-0 cursor-pointer"
                          title="Reset to default"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsReorderModalOpen(false)}
                className="px-6 py-2.5 rounded-xl bg-[#0066FF] hover:bg-blue-600 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
