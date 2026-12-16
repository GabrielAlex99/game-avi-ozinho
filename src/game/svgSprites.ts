import type { BossArchetype, ConsumableType, EnemyType, ObstacleKind, ShipId } from './types';

export type SpriteKey =
  | `ship_${ShipId}`
  | `enemy_${EnemyType}`
  | `boss_${BossArchetype}`
  | 'boss_turret_destructible'
  | 'boss_turret_emitter'
  | 'boss_turret_crater'
  | `obs_${ObstacleKind}`
  | `pickup_${ConsumableType}`;

export interface CachedSpriteEntry {
  img: HTMLImageElement;
  loaded: boolean;
  flashCanvas: HTMLCanvasElement | null;
  shadowCanvas: HTMLCanvasElement | null;
}

/**
 * High-detail procedural aerospace SVG definitions.
 * Every SVG uses explicit width/height/viewBox, metallic linear & radial gradients,
 * panel seams, rivets, glass cockpits with specular highlights, intakes & exhaust ports.
 */
export const SVG_SPRITE_MARKUP: Record<SpriteKey, string> = {
  // =========================================================================
  // 1. PLAYER FLEET (4 unique jets pointing UP, centered on 128x128 viewBox)
  // =========================================================================
  ship_valkyrie: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="vkHull" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F8FAFC"/>
        <stop offset="42%" stop-color="#CBD5E1"/>
        <stop offset="100%" stop-color="#475569"/>
      </linearGradient>
      <linearGradient id="vkWing" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#38BDF8"/>
        <stop offset="55%" stop-color="#0284C7"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="vkGlass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#7DD3FC"/>
        <stop offset="45%" stop-color="#0F172A"/>
        <stop offset="100%" stop-color="#020617"/>
      </linearGradient>
    </defs>
    <!-- Forward Canards -->
    <polygon points="64,26 90,42 86,50 42,50 38,42" fill="url(#vkHull)" stroke="#071020" stroke-width="2.4" stroke-linejoin="round"/>
    <!-- Swept Delta Main Wings -->
    <polygon points="64,34 118,86 112,98 82,88 46,88 16,98 10,86" fill="url(#vkWing)" stroke="#071020" stroke-width="2.6" stroke-linejoin="round"/>
    <!-- Wing Tactical Stripes & Panel Lines -->
    <polyline points="24,84 44,68 84,68 104,84" fill="none" stroke="#E0F2FE" stroke-width="2.4" stroke-linecap="round"/>
    <line x1="20" y1="90" x2="46" y2="79" stroke="#071020" stroke-width="1.5" opacity="0.55"/>
    <line x1="108" y1="90" x2="82" y2="79" stroke="#071020" stroke-width="1.5" opacity="0.55"/>
    <!-- Air Intakes -->
    <polygon points="43,48 51,44 50,76 41,72" fill="#1E293B" stroke="#071020" stroke-width="1.8"/>
    <polygon points="85,48 77,44 78,76 87,72" fill="#1E293B" stroke="#071020" stroke-width="1.8"/>
    <!-- Exhaust Nozzles -->
    <rect x="44" y="96" width="13" height="10" rx="2" fill="#334155" stroke="#071020" stroke-width="2"/>
    <rect x="71" y="96" width="13" height="10" rx="2" fill="#334155" stroke="#071020" stroke-width="2"/>
    <!-- Central Fuselage -->
    <polygon points="64,8 79,50 86,98 72,94 64,104 56,94 42,98 49,50" fill="url(#vkHull)" stroke="#071020" stroke-width="2.6" stroke-linejoin="round"/>
    <!-- Fuselage Spine & Rivets -->
    <line x1="64" y1="16" x2="64" y2="98" stroke="#0F172A" stroke-width="1.4" opacity="0.45"/>
    <circle cx="52" cy="70" r="1.5" fill="#0F172A" opacity="0.55"/>
    <circle cx="76" cy="70" r="1.5" fill="#0F172A" opacity="0.55"/>
    <circle cx="50" cy="86" r="1.5" fill="#0F172A" opacity="0.55"/>
    <circle cx="78" cy="86" r="1.5" fill="#0F172A" opacity="0.55"/>
    <!-- Glass Cockpit Canopy -->
    <ellipse cx="64" cy="50" rx="8.5" ry="17" fill="url(#vkGlass)" stroke="#334155" stroke-width="2"/>
    <line x1="56.5" y1="52" x2="71.5" y2="52" stroke="#475569" stroke-width="1.8"/>
    <ellipse cx="61" cy="43" rx="2.6" ry="7.2" fill="#E0F2FE" opacity="0.85" transform="rotate(-10 61 43)"/>
    <!-- Nav Lights -->
    <circle cx="15" cy="88" r="3.2" fill="#F43F5E"/>
    <circle cx="113" cy="88" r="3.2" fill="#34D399"/>
  </svg>`,

  ship_blade: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="blHull" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ECFDF5"/>
        <stop offset="45%" stop-color="#5EEAD4"/>
        <stop offset="100%" stop-color="#0F766E"/>
      </linearGradient>
      <linearGradient id="blWing" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#14B8A6"/>
        <stop offset="55%" stop-color="#0F172A"/>
        <stop offset="100%" stop-color="#020617"/>
      </linearGradient>
      <linearGradient id="blGlass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#99F6E4"/>
        <stop offset="50%" stop-color="#0F172A"/>
        <stop offset="100%" stop-color="#020617"/>
      </linearGradient>
    </defs>
    <!-- Forward-Swept Stealth Razor Wings -->
    <polygon points="64,50 114,32 120,48 86,90 42,90 8,48 14,32" fill="url(#blWing)" stroke="#041016" stroke-width="2.6" stroke-linejoin="round"/>
    <!-- Glowing Wing Leading Edges -->
    <polyline points="16,40 44,68 84,68 112,40" fill="none" stroke="#5EEAD4" stroke-width="2.6" stroke-linecap="round"/>
    <!-- Rear Stabilizer Fins -->
    <polygon points="44,82 28,104 42,102 52,92" fill="#1E293B" stroke="#041016" stroke-width="2"/>
    <polygon points="84,82 100,104 86,102 76,92" fill="#1E293B" stroke="#041016" stroke-width="2"/>
    <!-- Twin High-Speed Afterburners -->
    <rect x="46" y="96" width="12" height="12" rx="2" fill="#334155" stroke="#041016" stroke-width="2"/>
    <rect x="70" y="96" width="12" height="12" rx="2" fill="#334155" stroke="#041016" stroke-width="2"/>
    <!-- Needle Stealth Fuselage -->
    <polygon points="64,4 77,54 83,104 64,92 45,104 51,54" fill="url(#blHull)" stroke="#041016" stroke-width="2.6" stroke-linejoin="round"/>
    <!-- Panel Seams & Sensor Ridge -->
    <line x1="64" y1="12" x2="64" y2="90" stroke="#0F172A" stroke-width="1.5" opacity="0.45"/>
    <polygon points="64,22 68,36 60,36" fill="#0F172A" opacity="0.5"/>
    <!-- Canopy -->
    <ellipse cx="64" cy="52" rx="7.5" ry="18" fill="url(#blGlass)" stroke="#115E59" stroke-width="2"/>
    <ellipse cx="61.2" cy="44" rx="2.3" ry="7.8" fill="#CCFBF1" opacity="0.88" transform="rotate(-8 61.2 44)"/>
    <!-- Nav Tips -->
    <circle cx="14" cy="40" r="3" fill="#F43F5E"/>
    <circle cx="114" cy="40" r="3" fill="#34D399"/>
  </svg>`,

  ship_bastion: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="baSteel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E2E8F0"/>
        <stop offset="48%" stop-color="#94A3B8"/>
        <stop offset="100%" stop-color="#334155"/>
      </linearGradient>
      <linearGradient id="baAmber" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FDE047"/>
        <stop offset="55%" stop-color="#D97706"/>
        <stop offset="100%" stop-color="#78350F"/>
      </linearGradient>
      <linearGradient id="baGlass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#BAE6FD"/>
        <stop offset="55%" stop-color="#0F172A"/>
        <stop offset="100%" stop-color="#020617"/>
      </linearGradient>
    </defs>
    <!-- Heavy Armored Wing Bridge -->
    <rect x="10" y="54" width="108" height="32" rx="8" fill="#1E293B" stroke="#040812" stroke-width="2.6"/>
    <!-- Hazard Yellow Armor Plates -->
    <rect x="16" y="60" width="96" height="8" rx="2" fill="url(#baAmber)" opacity="0.9"/>
    <!-- Twin Heavy Boom Hulls -->
    <polygon points="34,16 48,34 48,100 20,100 20,34" fill="url(#baSteel)" stroke="#040812" stroke-width="2.6" stroke-linejoin="round"/>
    <polygon points="94,16 108,34 108,100 80,100 80,34" fill="url(#baSteel)" stroke="#040812" stroke-width="2.6" stroke-linejoin="round"/>
    <!-- Quad Forward Heavy Barrels -->
    <rect x="26" y="6" width="5" height="16" rx="1.5" fill="#CBD5E1" stroke="#040812" stroke-width="1.6"/>
    <rect x="37" y="10" width="5" height="14" rx="1.5" fill="#CBD5E1" stroke="#040812" stroke-width="1.6"/>
    <rect x="86" y="10" width="5" height="14" rx="1.5" fill="#CBD5E1" stroke="#040812" stroke-width="1.6"/>
    <rect x="97" y="6" width="5" height="16" rx="1.5" fill="#CBD5E1" stroke="#040812" stroke-width="1.6"/>
    <!-- Heavy Thruster Nozzles -->
    <rect x="24" y="98" width="20" height="10" rx="2" fill="#334155" stroke="#040812" stroke-width="2"/>
    <rect x="84" y="98" width="20" height="10" rx="2" fill="#334155" stroke="#040812" stroke-width="2"/>
    <!-- Reinforced Command Pod -->
    <polygon points="64,14 82,46 82,92 46,92 46,46" fill="url(#baAmber)" stroke="#040812" stroke-width="2.6" stroke-linejoin="round"/>
    <!-- Armor Rivets -->
    <circle cx="28" cy="48" r="2" fill="#0F172A"/>
    <circle cx="40" cy="48" r="2" fill="#0F172A"/>
    <circle cx="88" cy="48" r="2" fill="#0F172A"/>
    <circle cx="100" cy="48" r="2" fill="#0F172A"/>
    <circle cx="28" cy="84" r="2" fill="#0F172A"/>
    <circle cx="100" cy="84" r="2" fill="#0F172A"/>
    <!-- Armored Canopy -->
    <rect x="54" y="42" width="20" height="26" rx="9" fill="url(#baGlass)" stroke="#334155" stroke-width="2.2"/>
    <line x1="54" y1="54" x2="74" y2="54" stroke="#64748B" stroke-width="2"/>
    <ellipse cx="60" cy="48" rx="2.5" ry="5.5" fill="#E0F2FE" opacity="0.82"/>
    <!-- Nav Lights -->
    <circle cx="13" cy="70" r="3" fill="#F43F5E"/>
    <circle cx="115" cy="70" r="3" fill="#34D399"/>
  </svg>`,

  ship_tempest: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="tpHull" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFF1F2"/>
        <stop offset="40%" stop-color="#FDA4AF"/>
        <stop offset="100%" stop-color="#881337"/>
      </linearGradient>
      <linearGradient id="tpWing" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F43F5E"/>
        <stop offset="55%" stop-color="#4C0519"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="tpGlass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FECDD3"/>
        <stop offset="48%" stop-color="#1E1B4B"/>
        <stop offset="100%" stop-color="#020617"/>
      </linearGradient>
    </defs>
    <!-- Wide Serrated Assault Delta Wings -->
    <polygon points="64,28 124,74 116,98 88,86 40,86 12,98 4,74" fill="url(#tpWing)" stroke="#070A14" stroke-width="2.6" stroke-linejoin="round"/>
    <!-- Wingtip Heavy Weapon Pods -->
    <rect x="8" y="64" width="10" height="28" rx="3" fill="#334155" stroke="#070A14" stroke-width="2"/>
    <rect x="110" y="64" width="10" height="28" rx="3" fill="#334155" stroke="#070A14" stroke-width="2"/>
    <!-- Accent Leading Chevron -->
    <polyline points="20,80 46,62 82,62 108,80" fill="none" stroke="#FECDD3" stroke-width="2.6" stroke-linecap="round"/>
    <!-- Triple Heavy Thrusters -->
    <rect x="35" y="96" width="14" height="10" rx="2" fill="#334155" stroke="#070A14" stroke-width="2"/>
    <rect x="57" y="98" width="14" height="10" rx="2" fill="#334155" stroke="#070A14" stroke-width="2"/>
    <rect x="79" y="96" width="14" height="10" rx="2" fill="#334155" stroke="#070A14" stroke-width="2"/>
    <!-- Heavy Central Assault Fuselage -->
    <polygon points="64,6 88,52 94,98 76,90 64,104 52,90 34,98 40,52" fill="url(#tpHull)" stroke="#070A14" stroke-width="2.6" stroke-linejoin="round"/>
    <!-- Armored Panel Seams -->
    <line x1="64" y1="14" x2="64" y2="96" stroke="#4C0519" stroke-width="1.6" opacity="0.5"/>
    <line x1="44" y1="68" x2="84" y2="68" stroke="#4C0519" stroke-width="1.5" opacity="0.45"/>
    <!-- Double-Frame Glass Canopy -->
    <ellipse cx="64" cy="49" rx="9" ry="18" fill="url(#tpGlass)" stroke="#475569" stroke-width="2"/>
    <line x1="56" y1="48" x2="72" y2="48" stroke="#94A3B8" stroke-width="1.6"/>
    <line x1="57" y1="56" x2="71" y2="56" stroke="#94A3B8" stroke-width="1.4"/>
    <ellipse cx="60.5" cy="42" rx="2.8" ry="6.8" fill="#FFE4E6" opacity="0.86" transform="rotate(-10 60.5 42)"/>
    <!-- Nav Lights -->
    <circle cx="13" cy="64" r="3" fill="#F43F5E"/>
    <circle cx="115" cy="64" r="3" fill="#34D399"/>
  </svg>`,

  // =========================================================================
  // 2. ENEMY CLASSES (7 distinct aircraft pointing DOWN, 128x128 viewBox)
  // =========================================================================
  enemy_scout: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="esHull" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FDA4AF"/>
        <stop offset="48%" stop-color="#E11D48"/>
        <stop offset="100%" stop-color="#4C0519"/>
      </linearGradient>
    </defs>
    <!-- Rear Thruster Collar -->
    <rect x="54" y="18" width="20" height="10" rx="2" fill="#334155" stroke="#070D19" stroke-width="2.2"/>
    <!-- Swept Interceptor Wings -->
    <polygon points="64,114 82,72 114,44 106,26 78,46 64,22 50,46 22,26 14,44 46,72" fill="url(#esHull)" stroke="#070D19" stroke-width="3" stroke-linejoin="round"/>
    <!-- Metallic Panel Trim -->
    <polyline points="26,42 50,58 78,58 102,42" fill="none" stroke="#FFE4E6" stroke-width="2.2" opacity="0.75"/>
    <line x1="64" y1="30" x2="64" y2="104" stroke="#070D19" stroke-width="1.6" opacity="0.45"/>
    <!-- Dark Glass Canopy -->
    <ellipse cx="64" cy="70" rx="7.5" ry="15" fill="#0F172A" stroke="#334155" stroke-width="2"/>
    <ellipse cx="61.5" cy="66" rx="2.4" ry="6.2" fill="#FECDD3" opacity="0.85"/>
  </svg>`,

  enemy_striker: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="stHull" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FED7AA"/>
        <stop offset="45%" stop-color="#EA580C"/>
        <stop offset="100%" stop-color="#431407"/>
      </linearGradient>
      <linearGradient id="stWing" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#475569"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
    </defs>
    <!-- Twin Rear Thrusters -->
    <rect x="44" y="16" width="12" height="12" rx="2" fill="#334155" stroke="#070D19" stroke-width="2"/>
    <rect x="72" y="16" width="12" height="12" rx="2" fill="#334155" stroke="#070D19" stroke-width="2"/>
    <!-- Wide Armored Gunship Wings -->
    <polygon points="64,92 120,56 112,26 16,26 8,56" fill="url(#stWing)" stroke="#070D19" stroke-width="3" stroke-linejoin="round"/>
    <!-- Twin Wing Autocannons -->
    <rect x="26" y="54" width="7" height="24" rx="2" fill="#CBD5E1" stroke="#070D19" stroke-width="2"/>
    <rect x="95" y="54" width="7" height="24" rx="2" fill="#CBD5E1" stroke="#070D19" stroke-width="2"/>
    <!-- Central Orange Assault Fuselage -->
    <polygon points="64,116 84,70 94,22 76,34 52,34 34,22 44,70" fill="url(#stHull)" stroke="#070D19" stroke-width="3" stroke-linejoin="round"/>
    <line x1="64" y1="36" x2="64" y2="108" stroke="#431407" stroke-width="1.8" opacity="0.5"/>
    <!-- Cockpit -->
    <ellipse cx="64" cy="74" rx="8.5" ry="15" fill="#0F172A" stroke="#475569" stroke-width="2"/>
    <ellipse cx="61.5" cy="70" rx="2.5" ry="6" fill="#FDBA74" opacity="0.88"/>
  </svg>`,

  enemy_kamikaze: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="kmHull" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FDE047"/>
        <stop offset="35%" stop-color="#EF4444"/>
        <stop offset="100%" stop-color="#7F1D1D"/>
      </linearGradient>
      <radialGradient id="kmCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="50%" stop-color="#FDE047"/>
        <stop offset="100%" stop-color="#EF4444"/>
      </radialGradient>
    </defs>
    <!-- Aggressive Jagged Crimson Fins -->
    <polygon points="64,120 88,68 112,20 82,38 64,22 46,38 16,20 40,68" fill="url(#kmHull)" stroke="#09040A" stroke-width="3" stroke-linejoin="round"/>
    <!-- Dark Armor Blades & Hazard Chevrons -->
    <polygon points="64,46 80,68 64,58 48,68" fill="#1E1B2E" opacity="0.85"/>
    <polyline points="30,34 48,62" stroke="#FEF08A" stroke-width="2.6" stroke-linecap="round"/>
    <polyline points="98,34 80,62" stroke="#FEF08A" stroke-width="2.6" stroke-linecap="round"/>
    <!-- Exposed Volatile Warhead Core at Nose -->
    <circle cx="64" cy="84" r="11" fill="url(#kmCore)" stroke="#450A0A" stroke-width="2.4"/>
    <circle cx="64" cy="84" r="4.5" fill="#FFFFFF"/>
  </svg>`,

  enemy_support: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="spHull" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E0F2FE"/>
        <stop offset="50%" stop-color="#0284C7"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <radialGradient id="spCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="45%" stop-color="#38BDF8"/>
        <stop offset="100%" stop-color="#0369A1"/>
      </radialGradient>
    </defs>
    <!-- Wide AWACS Shield-Generator Hull -->
    <polygon points="64,110 118,74 110,36 86,20 42,20 18,36 10,74" fill="url(#spHull)" stroke="#071020" stroke-width="3" stroke-linejoin="round"/>
    <!-- Metallic Wing Panels & Rivets -->
    <line x1="26" y1="68" x2="102" y2="68" stroke="#0F172A" stroke-width="2" opacity="0.45"/>
    <circle cx="24" cy="54" r="2.2" fill="#BAE6FD"/>
    <circle cx="104" cy="54" r="2.2" fill="#BAE6FD"/>
    <circle cx="38" cy="34" r="2.2" fill="#BAE6FD"/>
    <circle cx="90" cy="34" r="2.2" fill="#BAE6FD"/>
    <!-- Concentric Energy Shield Emitter Rings -->
    <circle cx="64" cy="60" r="28" fill="#0F172A" stroke="#7DD3FC" stroke-width="2.8"/>
    <circle cx="64" cy="60" r="20" fill="none" stroke="#38BDF8" stroke-width="2.4" stroke-dasharray="7 5"/>
    <circle cx="64" cy="60" r="12" fill="url(#spCore)" stroke="#E0F2FE" stroke-width="1.8"/>
  </svg>`,

  enemy_sniper: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="snBody" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E9D5FF"/>
        <stop offset="45%" stop-color="#7E22CE"/>
        <stop offset="100%" stop-color="#1E1B4B"/>
      </linearGradient>
      <linearGradient id="snRail" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#CBD5E1"/>
        <stop offset="100%" stop-color="#334155"/>
      </linearGradient>
    </defs>
    <!-- Swept Stabilizer Wings -->
    <polygon points="64,54 114,22 100,10 28,10 14,22" fill="#334155" stroke="#070A14" stroke-width="2.8" stroke-linejoin="round"/>
    <!-- Central Violet Chassis -->
    <polygon points="44,18 84,18 78,66 50,66" fill="url(#snBody)" stroke="#070A14" stroke-width="2.8" stroke-linejoin="round"/>
    <!-- Elongated Twin Magnetic Accelerator Rail Barrels -->
    <polygon points="48,54 57,54 59,122 52,122" fill="url(#snRail)" stroke="#070A14" stroke-width="2.4" stroke-linejoin="round"/>
    <polygon points="80,54 71,54 69,122 76,122" fill="url(#snRail)" stroke="#070A14" stroke-width="2.4" stroke-linejoin="round"/>
    <!-- Laser Accelerator Coils -->
    <rect x="53" y="76" width="22" height="5" rx="1.5" fill="#F43F5E" opacity="0.85"/>
    <rect x="54" y="94" width="20" height="5" rx="1.5" fill="#F43F5E" opacity="0.85"/>
    <!-- Optical Red Targeting Lens -->
    <circle cx="64" cy="48" r="9" fill="#0F172A" stroke="#C084FC" stroke-width="2.2"/>
    <circle cx="64" cy="48" r="5" fill="#F43F5E"/>
    <circle cx="62" cy="46" r="1.8" fill="#FFFFFF"/>
  </svg>`,

  enemy_bomber: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="bmWing" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#CBD5E1"/>
        <stop offset="50%" stop-color="#64748B"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
      <linearGradient id="bmFuse" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="100%" stop-color="#334155"/>
      </linearGradient>
    </defs>
    <!-- Wide Strategic Wings -->
    <polygon points="6,56 20,34 108,34 122,56 112,80 16,80" fill="url(#bmWing)" stroke="#070D19" stroke-width="3" stroke-linejoin="round"/>
    <!-- 4 Wing Engine Nacelles -->
    <rect x="18" y="48" width="12" height="34" rx="4" fill="#1E293B" stroke="#070D19" stroke-width="2.2"/>
    <rect x="38" y="48" width="12" height="34" rx="4" fill="#1E293B" stroke="#070D19" stroke-width="2.2"/>
    <rect x="78" y="48" width="12" height="34" rx="4" fill="#1E293B" stroke="#070D19" stroke-width="2.2"/>
    <rect x="98" y="48" width="12" height="34" rx="4" fill="#1E293B" stroke="#070D19" stroke-width="2.2"/>
    <!-- Heavy Central Fuselage + Tail -->
    <polygon points="64,116 82,92 80,26 94,16 34,16 48,26 46,92" fill="url(#bmFuse)" stroke="#070D19" stroke-width="3" stroke-linejoin="round"/>
    <!-- Tactical Stripe & Rivets -->
    <rect x="52" y="34" width="24" height="6" rx="2" fill="#E11D48"/>
    <circle cx="24" cy="42" r="2" fill="#0F172A"/>
    <circle cx="104" cy="42" r="2" fill="#0F172A"/>
    <!-- Glowing Plasma Ordnance Core -->
    <circle cx="64" cy="68" r="12" fill="#0F172A" stroke="#FB7185" stroke-width="2.4"/>
    <circle cx="64" cy="68" r="7" fill="#F43F5E"/>
    <circle cx="64" cy="68" r="3" fill="#FFE4E6"/>
  </svg>`,

  enemy_cruiser: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="crHull" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E2E8F0"/>
        <stop offset="45%" stop-color="#475569"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <radialGradient id="crCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="45%" stop-color="#C084FC"/>
        <stop offset="100%" stop-color="#7E22CE"/>
      </radialGradient>
    </defs>
    <!-- Rear Heavy Thrusters -->
    <rect x="24" y="12" width="16" height="12" rx="2" fill="#334155" stroke="#050812" stroke-width="2"/>
    <rect x="88" y="12" width="16" height="12" rx="2" fill="#334155" stroke="#050812" stroke-width="2"/>
    <!-- Double-Armored Twin Catamaran Warship Hull -->
    <polygon points="18,20 46,20 50,42 78,42 82,20 110,20 122,74 102,114 80,102 74,84 54,84 48,102 26,114 6,74" fill="url(#crHull)" stroke="#050812" stroke-width="3" stroke-linejoin="round"/>
    <!-- Outer Layered Reactive Armor Plates -->
    <polygon points="14,50 32,44 36,96 20,98" fill="#BE123C" stroke="#050812" stroke-width="2.2"/>
    <polygon points="114,50 96,44 92,96 108,98" fill="#BE123C" stroke="#050812" stroke-width="2.2"/>
    <!-- Rivets & Bulkhead Seams -->
    <circle cx="24" cy="34" r="2.2" fill="#CBD5E1"/>
    <circle cx="104" cy="34" r="2.2" fill="#CBD5E1"/>
    <circle cx="26" cy="74" r="2.2" fill="#FECDD3"/>
    <circle cx="102" cy="74" r="2.2" fill="#FECDD3"/>
    <!-- Central Radial Plasma Ring Emitter -->
    <circle cx="64" cy="64" r="19" fill="#0F172A" stroke="#E879F9" stroke-width="2.8"/>
    <circle cx="64" cy="64" r="11" fill="url(#crCore)"/>
  </svg>`,

  // =========================================================================
  // 3. THREE IMPOSING BOSSES + SEPARATE TURRET SPRITES (320x180 & 64x64)
  // =========================================================================
  boss_dreadnought: `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
    <defs>
      <linearGradient id="dnHull" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="48%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="dnPlate" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FB7185"/>
        <stop offset="55%" stop-color="#BE123C"/>
        <stop offset="100%" stop-color="#4C0519"/>
      </linearGradient>
      <radialGradient id="dnCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="45%" stop-color="#F43F5E"/>
        <stop offset="100%" stop-color="#881337"/>
      </radialGradient>
    </defs>
    <!-- Quad Rear Dreadnought Thruster Housings -->
    <rect x="52" y="14" width="28" height="16" rx="3" fill="#1E293B" stroke="#040812" stroke-width="2.5"/>
    <rect x="108" y="12" width="26" height="16" rx="3" fill="#1E293B" stroke="#040812" stroke-width="2.5"/>
    <rect x="186" y="12" width="26" height="16" rx="3" fill="#1E293B" stroke="#040812" stroke-width="2.5"/>
    <rect x="240" y="14" width="28" height="16" rx="3" fill="#1E293B" stroke="#040812" stroke-width="2.5"/>
    <!-- Massive Dreadnought Main Hull -->
    <polygon points="10,78 48,22 272,22 310,78 286,142 212,168 108,168 34,142" fill="url(#dnHull)" stroke="#040812" stroke-width="4" stroke-linejoin="round"/>
    <!-- Crimson Armored Flank Wings -->
    <polygon points="28,78 78,34 114,132 54,126" fill="url(#dnPlate)" stroke="#040812" stroke-width="2.8" stroke-linejoin="round"/>
    <polygon points="292,78 242,34 206,132 266,126" fill="url(#dnPlate)" stroke="#040812" stroke-width="2.8" stroke-linejoin="round"/>
    <!-- Heavy Central Forward Cannon Aperture -->
    <polygon points="136,124 184,124 176,174 144,174" fill="#1E293B" stroke="#040812" stroke-width="3"/>
    <rect x="150" y="146" width="20" height="24" rx="4" fill="#F97316"/>
    <!-- Structural Seams & Armor Rivets -->
    <line x1="60" y1="36" x2="260" y2="36" stroke="#CBD5E1" stroke-width="1.6" opacity="0.32"/>
    <circle cx="62" cy="54" r="3" fill="#CBD5E1"/>
    <circle cx="258" cy="54" r="3" fill="#CBD5E1"/>
    <circle cx="116" cy="48" r="3" fill="#CBD5E1"/>
    <circle cx="204" cy="48" r="3" fill="#CBD5E1"/>
    <!-- Command Bridge Deck & Pulsing Core -->
    <rect x="122" y="54" width="76" height="68" rx="14" fill="#1E293B" stroke="#040812" stroke-width="3"/>
    <circle cx="160" cy="88" r="24" fill="#0F172A" stroke="#FB7185" stroke-width="3"/>
    <circle cx="160" cy="88" r="16" fill="url(#dnCore)"/>
    <!-- Turret Mounting Sockets -->
    <circle cx="66" cy="112" r="18" fill="#0F172A" stroke="#475569" stroke-width="2.5"/>
    <circle cx="254" cy="112" r="18" fill="#0F172A" stroke="#475569" stroke-width="2.5"/>
  </svg>`,

  boss_carrier: `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
    <defs>
      <linearGradient id="caHull" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="45%" stop-color="#312E81"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="caBay" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FDE047"/>
        <stop offset="55%" stop-color="#F59E0B"/>
        <stop offset="100%" stop-color="#9A3412"/>
      </linearGradient>
      <radialGradient id="caCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="48%" stop-color="#EC4899"/>
        <stop offset="100%" stop-color="#831843"/>
      </radialGradient>
    </defs>
    <!-- Swept Bio-Mechanical Hive Carrier Hull -->
    <polygon points="160,174 226,136 312,80 286,20 206,10 114,10 34,20 8,80 94,136" fill="url(#caHull)" stroke="#050814" stroke-width="4" stroke-linejoin="round"/>
    <!-- Armored Carapace Ribs -->
    <polyline points="42,74 106,36 214,36 278,74" fill="none" stroke="#F472B6" stroke-width="3" opacity="0.65"/>
    <polyline points="56,108 118,128 202,128 264,108" fill="none" stroke="#FBBF24" stroke-width="2.4" opacity="0.65"/>
    <!-- Left & Right Glowing Drone Hangar Launch Bays -->
    <rect x="64" y="64" width="44" height="58" rx="6" fill="#0B1120" stroke="#F59E0B" stroke-width="2.6"/>
    <rect x="72" y="72" width="28" height="42" rx="4" fill="url(#caBay)"/>
    <line x1="72" y1="86" x2="100" y2="86" stroke="#0B1120" stroke-width="2.4"/>
    <line x1="72" y1="100" x2="100" y2="100" stroke="#0B1120" stroke-width="2.4"/>

    <rect x="212" y="64" width="44" height="58" rx="6" fill="#0B1120" stroke="#F59E0B" stroke-width="2.6"/>
    <rect x="220" y="72" width="28" height="42" rx="4" fill="url(#caBay)"/>
    <line x1="220" y1="86" x2="248" y2="86" stroke="#0B1120" stroke-width="2.4"/>
    <line x1="220" y1="100" x2="248" y2="100" stroke="#0B1120" stroke-width="2.4"/>
    <!-- Central Hive Command Spire -->
    <polygon points="160,34 196,68 188,128 132,128 124,68" fill="#1E293B" stroke="#050814" stroke-width="3"/>
    <circle cx="160" cy="86" r="22" fill="#0F172A" stroke="#F59E0B" stroke-width="3"/>
    <circle cx="160" cy="86" r="14" fill="url(#caCore)"/>
  </svg>`,

  boss_fortress: `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="192" viewBox="0 0 320 192">
    <defs>
      <linearGradient id="ftHull" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#CBD5E1"/>
        <stop offset="48%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#0B1120"/>
      </linearGradient>
      <radialGradient id="ftCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="42%" stop-color="#A78BFA"/>
        <stop offset="100%" stop-color="#4C1D95"/>
      </radialGradient>
    </defs>
    <!-- Octagonal Armored Orbital Station -->
    <polygon points="104,12 216,12 292,56 292,136 216,180 104,180 28,136 28,56" fill="url(#ftHull)" stroke="#040812" stroke-width="4" stroke-linejoin="round"/>
    <!-- Outer Capacitor Solar Panels -->
    <polygon points="44,64 88,34 94,76 44,94" fill="#1E1B4B" stroke="#38BDF8" stroke-width="2.2"/>
    <polygon points="276,64 232,34 226,76 276,94" fill="#1E1B4B" stroke="#38BDF8" stroke-width="2.2"/>
    <polygon points="44,128 88,158 94,116 44,98" fill="#1E1B4B" stroke="#A78BFA" stroke-width="2.2"/>
    <polygon points="276,128 232,158 226,116 276,98" fill="#1E1B4B" stroke="#A78BFA" stroke-width="2.2"/>
    <!-- Reinforced Inner Ring -->
    <circle cx="160" cy="96" r="64" fill="#0F172A" stroke="#64748B" stroke-width="3.5"/>
    <circle cx="160" cy="96" r="50" fill="none" stroke="#38BDF8" stroke-width="2.6" stroke-dasharray="14 8"/>
    <!-- Orbital Core Reactor -->
    <circle cx="160" cy="96" r="28" fill="#1E1B4B" stroke="#A78BFA" stroke-width="3.2"/>
    <circle cx="160" cy="96" r="18" fill="url(#ftCore)"/>
    <!-- Bulkhead Rivets -->
    <circle cx="116" cy="24" r="3" fill="#E2E8F0"/>
    <circle cx="204" cy="24" r="3" fill="#E2E8F0"/>
    <circle cx="116" cy="168" r="3" fill="#E2E8F0"/>
    <circle cx="204" cy="168" r="3" fill="#E2E8F0"/>
  </svg>`,

  // Boss Turret sprites (oriented pointing RIGHT along +X so ctx.rotate(t.angle) aligns barrels!)
  boss_turret_destructible: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="tdBase" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
    </defs>
    <!-- Twin Heavy Autocannon Barrels -->
    <rect x="34" y="18" width="26" height="8" rx="2" fill="#CBD5E1" stroke="#020617" stroke-width="2.2"/>
    <rect x="34" y="38" width="26" height="8" rx="2" fill="#CBD5E1" stroke="#020617" stroke-width="2.2"/>
    <rect x="52" y="17" width="8" height="10" rx="1.5" fill="#F59E0B" stroke="#020617" stroke-width="1.6"/>
    <rect x="52" y="37" width="8" height="10" rx="1.5" fill="#F59E0B" stroke="#020617" stroke-width="1.6"/>
    <!-- Armored Turret Dome -->
    <circle cx="28" cy="32" r="18" fill="url(#tdBase)" stroke="#020617" stroke-width="2.8"/>
    <circle cx="28" cy="32" r="10" fill="#0F172A" stroke="#F59E0B" stroke-width="2.2"/>
    <circle cx="30" cy="32" r="4.5" fill="#FDE047"/>
  </svg>`,

  boss_turret_emitter: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="teBase" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="55%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <radialGradient id="teLens" cx="45%" cy="45%" r="55%">
        <stop offset="0%" stop-color="#E0F2FE"/>
        <stop offset="60%" stop-color="#38BDF8"/>
        <stop offset="100%" stop-color="#0369A1"/>
      </radialGradient>
    </defs>
    <rect x="32" y="21" width="24" height="6" rx="2" fill="#CBD5E1" stroke="#020617" stroke-width="2"/>
    <rect x="32" y="37" width="24" height="6" rx="2" fill="#CBD5E1" stroke="#020617" stroke-width="2"/>
    <circle cx="28" cy="32" r="16" fill="url(#teBase)" stroke="#020617" stroke-width="2.6"/>
    <circle cx="30" cy="32" r="6.8" fill="url(#teLens)" stroke="#E0F2FE" stroke-width="1.6"/>
  </svg>`,

  boss_turret_crater: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <defs>
      <radialGradient id="tcEmber" cx="50%" cy="50%" r="55%">
        <stop offset="0%" stop-color="#FDE047"/>
        <stop offset="45%" stop-color="#F97316"/>
        <stop offset="100%" stop-color="#1C1917"/>
      </radialGradient>
    </defs>
    <polygon points="32,12 45,17 52,30 46,46 31,52 17,45 12,31 19,17" fill="#090D16" stroke="#475569" stroke-width="2.6"/>
    <circle cx="32" cy="32" r="11" fill="#1C1917" stroke="#78350F" stroke-width="2"/>
    <circle cx="32" cy="32" r="6.5" fill="url(#tcEmber)" opacity="0.9"/>
    <line x1="20" y1="22" x2="28" y2="28" stroke="#94A3B8" stroke-width="1.6"/>
    <line x1="44" y1="40" x2="36" y2="35" stroke="#94A3B8" stroke-width="1.6"/>
  </svg>`,

  // =========================================================================
  // 4. OBSTACLES & CONSUMABLE PICKUP CAPSULES (96x96 & 64x64)
  // =========================================================================
  obs_asteroid: `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
    <defs>
      <radialGradient id="astG" cx="34%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#CBD5E1"/>
        <stop offset="48%" stop-color="#64748B"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </radialGradient>
    </defs>
    <polygon points="48,6 74,14 89,36 86,64 66,87 38,90 14,76 7,48 18,20" fill="url(#astG)" stroke="#0B1120" stroke-width="3.2" stroke-linejoin="round"/>
    <!-- Sculpted Craters with Lit Rim -->
    <circle cx="35" cy="34" r="11" fill="#334155" stroke="#94A3B8" stroke-width="1.6"/>
    <circle cx="33" cy="32" r="7" fill="#1E293B" opacity="0.7"/>
    <circle cx="62" cy="56" r="13" fill="#334155" stroke="#94A3B8" stroke-width="1.6"/>
    <circle cx="60" cy="54" r="8.5" fill="#1E293B" opacity="0.72"/>
    <circle cx="38" cy="68" r="7" fill="#1E293B" stroke="#64748B" stroke-width="1.4"/>
    <circle cx="64" cy="28" r="6" fill="#475569" stroke="#CBD5E1" stroke-width="1.2"/>
  </svg>`,

  obs_rock: `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
    <defs>
      <radialGradient id="rkG" cx="34%" cy="28%" r="72%">
        <stop offset="0%" stop-color="#D99B66"/>
        <stop offset="50%" stop-color="#8C5332"/>
        <stop offset="100%" stop-color="#3B1F11"/>
      </radialGradient>
    </defs>
    <polygon points="46,8 78,18 90,44 79,76 52,89 22,82 8,54 16,24" fill="url(#rkG)" stroke="#1C0E08" stroke-width="3.2" stroke-linejoin="round"/>
    <!-- Stratified Rock Facets & Craters -->
    <polyline points="20,40 46,32 76,42" fill="none" stroke="#FDBA74" stroke-width="2" opacity="0.45"/>
    <circle cx="36" cy="54" r="10" fill="#5C321C" stroke="#B4764D" stroke-width="1.5"/>
    <circle cx="62" cy="34" r="8" fill="#5C321C" stroke="#D99B66" stroke-width="1.4"/>
    <circle cx="60" cy="66" r="9" fill="#432212" stroke="#9A5B36" stroke-width="1.4"/>
  </svg>`,

  obs_debris: `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
    <defs>
      <linearGradient id="dbMetal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="48%" stop-color="#475569"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
    </defs>
    <!-- Armored Indestructible Bulkhead Plate -->
    <rect x="8" y="16" width="80" height="64" rx="10" fill="url(#dbMetal)" stroke="#020617" stroke-width="3.4"/>
    <!-- Diagonal Yellow/Black Industrial Hazard Band -->
    <rect x="14" y="40" width="68" height="16" rx="2" fill="#F59E0B" stroke="#0F172A" stroke-width="2"/>
    <polygon points="20,40 30,40 24,56 14,56" fill="#0F172A"/>
    <polygon points="38,40 48,40 42,56 32,56" fill="#0F172A"/>
    <polygon points="56,40 66,40 60,56 50,56" fill="#0F172A"/>
    <polygon points="74,40 82,40 78,56 68,56" fill="#0F172A"/>
    <!-- Structural Bolts / Rivets -->
    <circle cx="20" cy="28" r="3.2" fill="#E2E8F0" stroke="#0F172A" stroke-width="1.4"/>
    <circle cx="76" cy="28" r="3.2" fill="#E2E8F0" stroke="#0F172A" stroke-width="1.4"/>
    <circle cx="20" cy="68" r="3.2" fill="#E2E8F0" stroke="#0F172A" stroke-width="1.4"/>
    <circle cx="76" cy="68" r="3.2" fill="#E2E8F0" stroke="#0F172A" stroke-width="1.4"/>
  </svg>`,

  pickup_medkit: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="pkMed" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#34D399"/>
        <stop offset="100%" stop-color="#047857"/>
      </linearGradient>
    </defs>
    <polygon points="22,8 42,8 56,22 56,42 42,56 22,56 8,42 8,22" fill="url(#pkMed)" stroke="#ECFDF5" stroke-width="3.2"/>
    <rect x="27" y="18" width="10" height="28" rx="2.5" fill="#FFFFFF"/>
    <rect x="18" y="27" width="28" height="10" rx="2.5" fill="#FFFFFF"/>
  </svg>`,

  pickup_quickShield: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="pkSh" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#38BDF8"/>
        <stop offset="100%" stop-color="#0369A1"/>
      </linearGradient>
    </defs>
    <polygon points="22,8 42,8 56,22 56,42 42,56 22,56 8,42 8,22" fill="url(#pkSh)" stroke="#E0F2FE" stroke-width="3.2"/>
    <path d="M32 16 L45 22 V33 C45 41.5 39 46.5 32 49 C25 46.5 19 41.5 19 33 V22 Z" fill="none" stroke="#FFFFFF" stroke-width="3.4" stroke-linejoin="round"/>
  </svg>`,

  pickup_overdrive: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="pkOv" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FBBF24"/>
        <stop offset="100%" stop-color="#B45309"/>
      </linearGradient>
    </defs>
    <polygon points="22,8 42,8 56,22 56,42 42,56 22,56 8,42 8,22" fill="url(#pkOv)" stroke="#FEF3C7" stroke-width="3.2"/>
    <polygon points="35,15 21,34 31,34 28,49 43,30 33,30" fill="#FFFFFF"/>
  </svg>`,

  pickup_magnet: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="pkMg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#A78BFA"/>
        <stop offset="100%" stop-color="#5B21B6"/>
      </linearGradient>
    </defs>
    <polygon points="22,8 42,8 56,22 56,42 42,56 22,56 8,42 8,22" fill="url(#pkMg)" stroke="#EDE9FE" stroke-width="3.2"/>
    <path d="M22 20 V33 C22 39.5 26.5 44 32 44 C37.5 44 42 39.5 42 33 V20" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
    <line x1="19" y1="24" x2="25" y2="24" stroke="#FDE047" stroke-width="3" stroke-linecap="round"/>
    <line x1="39" y1="24" x2="45" y2="24" stroke="#FDE047" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  pickup_weaponMod: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="pkWp" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#2DD4BF"/>
        <stop offset="100%" stop-color="#0F766E"/>
      </linearGradient>
    </defs>
    <polygon points="22,8 42,8 56,22 56,42 42,56 22,56 8,42 8,22" fill="url(#pkWp)" stroke="#CCFBF1" stroke-width="3.2"/>
    <circle cx="32" cy="32" r="11" fill="none" stroke="#FFFFFF" stroke-width="2.6"/>
    <line x1="32" y1="16" x2="32" y2="48" stroke="#FFFFFF" stroke-width="2.4"/>
    <line x1="16" y1="32" x2="48" y2="32" stroke="#FFFFFF" stroke-width="2.4"/>
    <circle cx="32" cy="32" r="3.5" fill="#FDE047"/>
  </svg>`,
};

const spriteCache = new Map<SpriteKey, CachedSpriteEntry>();
const dataUrlCache = new Map<SpriteKey, string>();
let preloadStarted = false;

export function svgToDataUrl(svg: string): string {
  const compact = svg.replace(/\s+/g, ' ').trim();
  if (typeof window !== 'undefined' && typeof window.btoa === 'function') {
    const encoded = window.btoa(unescape(encodeURIComponent(compact)));
    return `data:image/svg+xml;base64,${encoded}`;
  }
  return `data:image/svg+xml;utf8,${encodeURIComponent(compact)}`;
}

export function getSpriteDataUrl(key: SpriteKey): string {
  let url = dataUrlCache.get(key);
  if (!url) {
    url = svgToDataUrl(SVG_SPRITE_MARKUP[key]);
    dataUrlCache.set(key, url);
  }
  return url;
}

function bakeTintedCanvas(img: HTMLImageElement, fillStyle: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const w = img.naturalWidth || img.width || 128;
  const h = img.naturalHeight || img.height || 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.drawImage(img, 0, 0, w, h);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = fillStyle;
  c.fillRect(0, 0, w, h);
  return canvas;
}

/**
 * Preloads every SVG string into an in-memory HTMLImageElement cache (plus
 * pre-baked white hit-flash and soft altitude shadow silhouettes) so
 * requestAnimationFrame only executes ultra-fast ctx.drawImage() calls.
 */
export function preloadSprites(): void {
  if (preloadStarted || typeof window === 'undefined' || typeof Image === 'undefined') {
    return;
  }
  preloadStarted = true;

  const keys = Object.keys(SVG_SPRITE_MARKUP) as SpriteKey[];
  for (const key of keys) {
    const img = new Image();
    img.decoding = 'async';
    const entry: CachedSpriteEntry = {
      img,
      loaded: false,
      flashCanvas: null,
      shadowCanvas: null,
    };
    spriteCache.set(key, entry);

    img.onload = () => {
      entry.loaded = true;
      entry.flashCanvas = bakeTintedCanvas(img, '#FFFFFF');
      entry.shadowCanvas = bakeTintedCanvas(img, 'rgba(2, 6, 16, 0.42)');
    };
    img.src = getSpriteDataUrl(key);
  }
}

export function getCachedSprite(key: SpriteKey): CachedSpriteEntry | null {
  if (!preloadStarted) {
    preloadSprites();
  }
  const entry = spriteCache.get(key);
  if (!entry || !entry.loaded) return null;
  return entry;
}
