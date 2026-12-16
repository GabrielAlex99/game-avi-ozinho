import { getSpriteDataUrl } from '../game/svgSprites';
import type { ShipId, SpecialId, UpgradeId, WeaponModeId } from '../game/types';

export function WeaponIconSvg({ weaponId, className = 'w-6 h-6' }: { weaponId: WeaponModeId; className?: string }) {
  if (weaponId === 'spread') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M12 19V5M12 19L5 7M12 19L19 7" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="5" r="2" fill="#E0F2FE" />
        <circle cx="5" cy="7" r="2" fill="#7DD3FC" />
        <circle cx="19" cy="7" r="2" fill="#7DD3FC" />
      </svg>
    );
  }
  if (weaponId === 'piercing') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M12 2L15.5 10L12 8.5L8.5 10L12 2Z" fill="#FB7185" />
        <line x1="12" y1="6" x2="12" y2="21.5" stroke="#FFE4E6" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M7 14H17" stroke="#F43F5E" strokeWidth="1.5" strokeDasharray="2 2" />
      </svg>
    );
  }
  if (weaponId === 'auxMissiles') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M6 19C6 13 8 10 12 6" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M18 19C18 13 16 10 12 6" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
        <polygon points="12,3 15,8 12,7 9,8" fill="#FEF3C7" />
        <circle cx="6" cy="19" r="2" fill="#FBBF24" />
        <circle cx="18" cy="19" r="2" fill="#FBBF24" />
      </svg>
    );
  }
  if (weaponId === 'shortLaser') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <rect x="9" y="3" width="6" height="15" rx="3" fill="#2DD4BF" fillOpacity="0.32" />
        <line x1="12" y1="4" x2="12" y2="18" stroke="#F0FDFA" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M8 21L12 17L16 21" stroke="#5EEAD4" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <line x1="9" y1="18" x2="9" y2="6" stroke="#CBD5E1" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="15" y1="18" x2="15" y2="6" stroke="#CBD5E1" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="9" cy="6" r="1.6" fill="#FFFFFF" />
      <circle cx="15" cy="6" r="1.6" fill="#FFFFFF" />
    </svg>
  );
}

export function ShipPreviewSvg({ shipId, className = 'w-16 h-16' }: { shipId: ShipId; className?: string }) {
  return (
    <img
      src={getSpriteDataUrl(`ship_${shipId}`)}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`${className} object-contain select-none drop-shadow-[0_6px_8px_rgba(2,6,16,0.55)]`}
    />
  );
}

export function SpecialIconSvg({ specialId, className = 'w-6 h-6' }: { specialId: SpecialId; className?: string }) {
  if (specialId === 'shield') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M12 2.5L20 6.5V12.5C20 17.2 16.5 20.5 12 22C7.5 20.5 4 17.2 4 12.5V6.5L12 2.5Z"
          fill="#38BDF8"
          fillOpacity="0.22"
          stroke="#7DD3FC"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M12 6.5L16.5 8.8V12.4C16.5 15.1 14.5 17.1 12 18.2" stroke="#E0F2FE" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (specialId === 'laser') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <rect x="9.5" y="2" width="5" height="20" rx="2.5" fill="#F43F5E" fillOpacity="0.32" />
        <line x1="12" y1="2.5" x2="12" y2="21.5" stroke="#FFE4E6" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M6 17L12 13L18 17" stroke="#FB7185" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (specialId === 'missiles') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M12 3L15 8V15L12 18L9 15V8L12 3Z" fill="#F59E0B" fillOpacity="0.3" stroke="#FCD34D" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M5 10L7 13V18L5 19.5L3 18V13L5 10Z" fill="#F59E0B" fillOpacity="0.25" stroke="#FBBF24" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M19 10L21 13V18L19 19.5L17 18V13L19 10Z" fill="#F59E0B" fillOpacity="0.25" stroke="#FBBF24" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="#C4B5FD" strokeWidth="1.6" strokeDasharray="3 3" />
      <circle cx="12" cy="12" r="5" fill="#A78BFA" fillOpacity="0.25" stroke="#DDD6FE" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="2" fill="#FFFFFF" />
    </svg>
  );
}

export function UpgradeIconSvg({ upgradeId, className = 'w-5 h-5' }: { upgradeId: UpgradeId; className?: string }) {
  if (upgradeId === 'damage') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M13 2L4 14H11L10 22L20 10H13L13 2Z" fill="#FB7185" fillOpacity="0.25" stroke="#FB7185" strokeWidth="1.9" strokeLinejoin="round" />
      </svg>
    );
  }
  if (upgradeId === 'fireRate') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M6 19V7M12 19V4M18 19V9" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M4 9L6 6L8 9M10 6L12 3L14 6M16 11L18 8L20 11" stroke="#BAE6FD" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (upgradeId === 'armor') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M12 3L19 6.5V12.5C19 16.8 15.8 19.9 12 21.5C8.2 19.9 5 16.8 5 12.5V6.5L12 3Z" fill="#34D399" fillOpacity="0.22" stroke="#34D399" strokeWidth="1.9" strokeLinejoin="round" />
      </svg>
    );
  }
  if (upgradeId === 'magnet') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M6 4V12C6 15.3 8.7 18 12 18C15.3 18 18 15.3 18 12V4" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M4.5 7H7.5M16.5 7H19.5" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M4 17L12 5L20 17L12 14L4 17Z" fill="#2DD4BF" fillOpacity="0.22" stroke="#2DD4BF" strokeWidth="1.9" strokeLinejoin="round" />
    </svg>
  );
}

export function XpOrbIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <polygon points="12,2 20,12 12,22 4,12" fill="#FBBF24" stroke="#78350F" strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points="12,6.5 16,12 12,17.5 8,12" fill="#FEF3C7" />
    </svg>
  );
}

export function TitleEmblemSvg() {
  return (
    <svg
      viewBox="0 0 380 86"
      className="w-full max-w-[330px] sm:max-w-[380px] h-auto select-none"
      role="img"
      aria-label="Aero Vórtice"
    >
      {/* Subtle geometric wing chevron framing */}
      <path d="M12 43L42 18H64L38 43L64 68H42L12 43Z" fill="#38BDF8" opacity="0.24" />
      <path d="M22 43L46 24H56L36 43L56 62H46L22 43Z" fill="#38BDF8" />
      <line x1="66" y1="68" x2="362" y2="68" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1.5" />
      <rect x="66" y="66.5" width="76" height="3" fill="#F59E0B" />

      <text
        x="68"
        y="46"
        fill="#F8FAFC"
        fontFamily="Barlow Condensed, sans-serif"
        fontWeight="800"
        fontSize="44"
        letterSpacing="4"
      >
        AERO VÓRTICE
      </text>
      <text
        x="70"
        y="62"
        fill="#94A3B8"
        fontFamily="Plus Jakarta Sans, sans-serif"
        fontWeight="600"
        fontSize="11.5"
        letterSpacing="2.8"
      >
        ESQUADRÃO ESTRATOSFÉRICO
      </text>
    </svg>
  );
}
