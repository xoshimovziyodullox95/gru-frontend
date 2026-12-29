import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getServiceTaxonomyLabel } from '../utils/serviceTaxonomyLabels';
import { setPageTitle } from '../utils/pageTitle';

const SECTIONS = {
  '/marketplace': 'Marketplace',
  '/marketplace/services': 'Ustalar va xizmatlar',
  '/marketplace/all': 'Barcha e’lonlar',
  '/marketplace/products': 'Mahsulotlar',
  '/marketplace/locations': 'Joylar',
};

// Qidiruv tizimlari har sahifani alohida ko'rishi uchun: o'z sarlavhasi va asosiy manzili (canonical)
export default function PageSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const path = pathname.replace(/\/+$/, '') || '/';
    const service = path.match(/^\/(?:marketplace\/)?services\/([^/]+)$/)?.[1];
    // "/" 2,6 soniyadan keyin "/home"ga o'tadi, "/services/x" esa "/marketplace/services/x" bilan bir xil
    const main = path === '/home' ? '/' : service ? `/marketplace/services/${service}` : path;

    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = `https://zumo.net.uz${main}`;
    setPageTitle(service ? getServiceTaxonomyLabel(service) : SECTIONS[path]);
  }, [pathname]);

  return null;
}
