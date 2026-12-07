import type { ReactNode, SVGProps } from 'react';

export type IconName = 'grid' | 'menu' | 'receipt' | 'star' | 'settings' | 'search' | 'plus' | 'logout' | 'arrow' | 'clock' | 'trend' | 'more' | 'edit' | 'trash' | 'close' | 'check' | 'chevron' | 'users' | 'wallet' | 'cart' | 'store' | 'chart' | 'bell' | 'copy' | 'download' | 'upload' | 'filter' | 'truck' | 'utensils' | 'layers' | 'flame' | 'category' | 'eye' | 'pause' | 'bulb';
interface IconProps extends SVGProps<SVGSVGElement> { name: IconName }

export default function Icon({ name, ...props }: IconProps) {
  const common = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, strokeWidth: 1.8 };
  const paths: Record<IconName, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" {...common} /><rect x="14" y="3" width="7" height="7" rx="1" {...common} /><rect x="3" y="14" width="7" height="7" rx="1" {...common} /><rect x="14" y="14" width="7" height="7" rx="1" {...common} /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" {...common} /></>,
    receipt: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" {...common} /><path d="M9 8h6M9 12h6" {...common} /></>,
    star: <path d="m12 3 2.78 5.63 6.22.9-4.5 4.38 1.06 6.2L12 17.2l-5.56 2.91 1.06-6.2L3 9.53l6.22-.9L12 3Z" {...common} />,
    settings: <><circle cx="12" cy="12" r="3" {...common} /><path d="m19 13 .1.1 1.1 1.8-1.5 1.5-1.8-1.1a7 7 0 0 1-1.2.5L15.4 18h-2.2l-.4-2.2a7 7 0 0 1-1.2-.5l-1.8 1.1-1.5-1.5 1.1-1.8a7 7 0 0 1-.5-1.2L6.7 11.5V9.3l2.2-.4a7 7 0 0 1 .5-1.2L8.3 5.9l1.5-1.5 1.8 1.1a7 7 0 0 1 1.2-.5l.4-2.2h2.2l.4 2.2a7 7 0 0 1 1.2.5l1.8-1.1 1.5 1.5-1.1 1.8a7 7 0 0 1 .5 1.2l2.2.4v2.2l-2.2.4a7 7 0 0 1-.5 1.2Z" {...common} transform="translate(-1 -1)" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.5" {...common} /><path d="m16 16 4.5 4.5" {...common} /></>,
    plus: <><path d="M12 5v14M5 12h14" {...common} /></>,
    logout: <><path d="M10 5H5v14h5M14 8l4 4-4 4M18 12H9" {...common} /></>,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" {...common} />,
    clock: <><circle cx="12" cy="12" r="8.5" {...common} /><path d="M12 7v5l3 2" {...common} /></>,
    trend: <><path d="m4 16 5-5 3 3 7-7" {...common} /><path d="M14 7h5v5" {...common} /></>,
    more: <><circle cx="5" cy="12" r="1" fill="currentColor" /><circle cx="12" cy="12" r="1" fill="currentColor" /><circle cx="19" cy="12" r="1" fill="currentColor" /></>,
    edit: <><path d="m4 16-.8 4.8L8 20l10.8-10.8a2.1 2.1 0 0 0-3-3L4 16Z" {...common} /><path d="m14.5 7.5 3 3" {...common} /></>,
    trash: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" {...common} /></>,
    close: <><path d="M6 6l12 12M18 6 6 18" {...common} /></>,
    check: <path d="m5 12 4.5 4.5L19 7" {...common} />,
    chevron: <path d="m8 10 4 4 4-4" {...common} />,
    users: <><circle cx="9" cy="8" r="3" {...common} /><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5v1" {...common} /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2" {...common} /><path d="M3 9h18M16 14h2" {...common} /></>,
    cart: <><path d="M3 4h2l2.5 11h10L20 8H6M9 19h.01M17 19h.01" {...common} /></>,
    store: <><path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" {...common} /><path d="M9 20v-6h6v6" {...common} /></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" {...common} /></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" {...common} /></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2" {...common} /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" {...common} /></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M4 20h16" {...common} /></>,
    upload: <><path d="M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5" {...common} /></>,
    filter: <><path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z" {...common} /></>,
    truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7" {...common} /><circle cx="7" cy="19" r="1.5" {...common} /><circle cx="18" cy="19" r="1.5" {...common} /></>,
    utensils: <><path d="M7 3v7M4 3v4a3 3 0 0 0 6 0V3M7 10v11M16 3v18M16 3c3 2 4 5 4 8h-4" {...common} /></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" {...common} /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" {...common} /></>,
    flame: <><path d="M12 22c4.4 0 7-3.1 7-7 0-3.4-2.1-5.8-4.5-8.5-.3 2-1.2 3.1-2.5 3.8C12 7.5 10.8 4.9 8 3 8.8 7.4 5 9.7 5 15c0 3.9 2.6 7 7 7Z" {...common} /><path d="M12 22c-2 0-3.2-1.4-3.2-3.2 0-1.4.8-2.4 2-3.7.2 1 .7 1.5 1.2 1.8.1-1.3.7-2.1 1.6-2.9.4 1.4 1.6 2.4 1.6 4.8 0 1.8-1.2 3.2-3.2 3.2Z" {...common} /></>,
    category: <><rect x="3" y="4" width="18" height="16" rx="3" {...common} /><path d="M8 9h8M8 13h5" {...common} /></>,
    eye: <><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z" {...common} /><circle cx="12" cy="12" r="2.5" {...common} /></>,
    pause: <><path d="M8 5v14M16 5v14" {...common} /></>,
    bulb: <><path d="M9 18h6M10 22h4M8.4 14.5A7 7 0 1 1 15.6 14.5c-.8.6-1.2 1.4-1.3 2.5h-4.6c-.1-1.1-.5-1.9-1.3-2.5Z" {...common} /></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" {...props}>{paths[name]}</svg>;
}
