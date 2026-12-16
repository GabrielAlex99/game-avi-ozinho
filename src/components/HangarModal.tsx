import { useState } from 'react';
import { AlertTriangle, ArrowLeft, Check, Lock, Play, Trash2 } from 'lucide-react';
import {
  SHIP_ORDER,
  SHIPS,
  SPECIAL_ORDER,
  SPECIALS,
  UPGRADE_ORDER,
  UPGRADES,
  WEAPON_MODE_ORDER,
  WEAPON_MODES,
} from '../game/config';
import { computePlayerStats, getUpgradeCost } from '../game/progression';
import type { SaveData, ShipId, SpecialId, UpgradeId, WeaponModeId } from '../game/types';
import { ShipPreviewSvg, SpecialIconSvg, UpgradeIconSvg, WeaponIconSvg, XpOrbIcon } from './ShipSvg';

type HangarTab = 'fleet' | 'upgrades' | 'weapons' | 'specials';

interface HangarModalProps {
  save: SaveData;
  onSelectOrBuyShip: (shipId: ShipId) => void;
  onBuyUpgrade: (upgradeId: UpgradeId) => void;
  onSelectOrBuyWeapon: (weaponId: WeaponModeId) => void;
  onSelectOrBuySpecial: (specialId: SpecialId) => void;
  onResetProgress: () => void;
  onClose: () => void;
  onPlayNow: () => void;
}

export function HangarModal({
  save,
  onSelectOrBuyShip,
  onBuyUpgrade,
  onSelectOrBuyWeapon,
  onSelectOrBuySpecial,
  onResetProgress,
  onClose,
  onPlayNow,
}: HangarModalProps) {
  const [tab, setTab] = useState<HangarTab>('fleet');
  const [confirmReset, setConfirmReset] = useState(false);
  const computed = computePlayerStats(save);

  const tabs: Array<{ id: HangarTab; label: string }> = [
    { id: 'fleet', label: 'Frota' },
    { id: 'upgrades', label: 'Upgrades' },
    { id: 'weapons', label: 'Armas' },
    { id: 'specials', label: 'Especiais' },
  ];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#040914]/92"
      role="dialog"
      aria-modal="true"
      aria-label="Hangar"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[#0B1528] border border-slate-700/80 shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Voltar ao menu"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#11203B] hover:bg-[#192D52] border border-slate-700/80 text-slate-200 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2
                className="text-xl sm:text-2xl font-extrabold tracking-wide text-white leading-none"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                HANGAR DE COMBATE
              </h2>
              <p className="text-xs text-slate-400 mt-1 truncate">
                {SHIPS[save.selectedShip].name} · {WEAPON_MODES[save.selectedWeapon].name} · {computed.maxHp} HP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#071020] border border-amber-500/30 font-mono tabular-nums text-sm font-bold text-amber-300"
              aria-label={`Saldo de XP: ${save.xp}`}
            >
              <XpOrbIcon className="w-4 h-4" />
              <span>{save.xp.toLocaleString('pt-BR')}</span>
            </div>
            <button
              type="button"
              onClick={onPlayNow}
              className="hidden sm:inline-flex min-h-[44px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Decolar
            </button>
          </div>
        </div>

        {/* 4 Category Tabs */}
        <div
          className="grid grid-cols-4 gap-1 p-1.5 mx-4 sm:mx-6 mt-3.5 rounded-xl bg-[#071020] border border-slate-800/90 shrink-0"
          role="tablist"
          aria-label="Categorias do Hangar"
        >
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`min-h-[44px] px-2 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-sky-500 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Category Content */}
        <div className="flex-1 overflow-y-auto hangar-scroll p-4 sm:p-6">
          {tab === 'fleet' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {SHIP_ORDER.map((id) => {
                const ship = SHIPS[id];
                const unlocked = save.unlockedShips.includes(id);
                const selected = save.selectedShip === id;
                const canAfford = save.xp >= ship.cost;

                return (
                  <div
                    key={id}
                    className={`p-4 rounded-xl border transition-colors flex flex-col justify-between gap-4 ${
                      selected
                        ? 'bg-[#112240] border-sky-400/90'
                        : 'bg-[#0E1B33] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-start gap-3.5">
                        <div className="w-16 h-16 rounded-xl bg-[#071020] border border-slate-800 flex items-center justify-center shrink-0">
                          <ShipPreviewSvg shipId={id} className="w-14 h-14" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="text-base font-bold text-white truncate">{ship.name}</h3>
                            <span className="text-xs font-medium text-sky-300 whitespace-nowrap">
                              {ship.role}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                            {ship.description}
                          </p>
                        </div>
                      </div>

                      {/* 4 Stat Bars */}
                      <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-4">
                        <StatMeter label="Dano" value={ship.ratingStats.firepower} color="#FB7185" />
                        <StatMeter label="Cadência" value={ship.ratingStats.rate} color="#38BDF8" />
                        <StatMeter label="Blindagem" value={ship.ratingStats.armor} color="#34D399" />
                        <StatMeter label="Velocidade" value={ship.ratingStats.speed} color="#FBBF24" />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!unlocked && !canAfford}
                      onClick={() => onSelectOrBuyShip(id)}
                      className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-400/50 cursor-default'
                          : unlocked
                            ? 'bg-slate-100 hover:bg-white text-slate-950 cursor-pointer'
                            : canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                              : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {selected ? (
                        <>
                          <Check className="w-4 h-4" />
                          Equipada
                        </>
                      ) : unlocked ? (
                        'Equipar Nave'
                      ) : (
                        <>
                          <Lock className="w-4 h-4" />
                          Desbloquear · {ship.cost.toLocaleString('pt-BR')} XP
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {UPGRADE_ORDER.map((id) => {
                const cfg = UPGRADES[id];
                const level = save.upgrades[id] ?? 0;
                const isMax = level >= cfg.maxLevel;
                const cost = getUpgradeCost(id, level);
                const canAfford = !isMax && save.xp >= cost;

                return (
                  <div
                    key={id}
                    className="p-4 rounded-xl bg-[#0E1B33] border border-slate-800 flex flex-col justify-between gap-3.5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[#071020] border border-slate-800 flex items-center justify-center shrink-0">
                            <UpgradeIconSvg upgradeId={id} className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-white leading-tight">
                              {cfg.name}
                            </h3>
                            <p className="text-xs text-slate-400 mt-0.5">{cfg.shortLabel}</p>
                          </div>
                        </div>
                        <span className="font-mono tabular-nums text-xs font-bold text-sky-300 whitespace-nowrap">
                          Nv {level}/{cfg.maxLevel}
                        </span>
                      </div>

                      <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">
                        {cfg.description}
                      </p>

                      {/* Level segments */}
                      <div className="flex items-center gap-1 mt-3" aria-hidden="true">
                        {Array.from({ length: cfg.maxLevel }).map((_, idx) => (
                          <span
                            key={idx}
                            className={`h-2 flex-1 rounded-sm ${
                              idx < level ? 'bg-sky-400' : 'bg-slate-800'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="text-xs font-mono tabular-nums text-slate-300">
                        Bônus atual: +{level * cfg.bonusPerLevel}
                        {cfg.unit}
                      </span>
                      <button
                        type="button"
                        disabled={isMax || !canAfford}
                        onClick={() => onBuyUpgrade(id)}
                        className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                          isMax
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 cursor-default'
                            : canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                              : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {isMax ? 'Máximo' : `Melhorar · ${cost.toLocaleString('pt-BR')} XP`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'weapons' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {WEAPON_MODE_ORDER.map((id) => {
                const cfg = WEAPON_MODES[id];
                const unlocked = save.unlockedWeapons.includes(id);
                const selected = save.selectedWeapon === id;
                const canAfford = save.xp >= cfg.cost;

                return (
                  <div
                    key={id}
                    className={`p-4 rounded-xl border transition-colors flex flex-col justify-between gap-4 ${
                      selected
                        ? 'bg-[#112240] border-sky-400/90'
                        : 'bg-[#0E1B33] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-[#071020] border border-slate-800 flex items-center justify-center shrink-0">
                        <WeaponIconSvg weaponId={id} className="w-7 h-7" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                          <h3 className="text-base font-bold text-white leading-snug">{cfg.name}</h3>
                          <span
                            className="text-xs font-semibold whitespace-nowrap"
                            style={{ color: cfg.accentColor }}
                          >
                            {cfg.role}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                          {cfg.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!unlocked && !canAfford}
                      onClick={() => onSelectOrBuyWeapon(id)}
                      className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-400/50 cursor-default'
                          : unlocked
                            ? 'bg-slate-100 hover:bg-white text-slate-950 cursor-pointer'
                            : canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                              : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {selected ? (
                        <>
                          <Check className="w-4 h-4" />
                          Equipada
                        </>
                      ) : unlocked ? (
                        'Equipar Arma'
                      ) : (
                        <>
                          <Lock className="w-4 h-4" />
                          Desbloquear · {cfg.cost.toLocaleString('pt-BR')} XP
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'specials' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {SPECIAL_ORDER.map((id) => {
                const cfg = SPECIALS[id];
                const unlocked = save.unlockedSpecials.includes(id);
                const selected = save.selectedSpecial === id;
                const canAfford = save.xp >= cfg.cost;

                return (
                  <div
                    key={id}
                    className={`p-4 rounded-xl border transition-colors flex flex-col justify-between gap-4 ${
                      selected
                        ? 'bg-[#112240] border-sky-400/90'
                        : 'bg-[#0E1B33] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-[#071020] border border-slate-800 flex items-center justify-center shrink-0">
                        <SpecialIconSvg specialId={id} className="w-7 h-7" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="text-base font-bold text-white truncate">{cfg.name}</h3>
                          <span
                            className="text-xs font-semibold whitespace-nowrap"
                            style={{ color: cfg.accentColor }}
                          >
                            {cfg.role}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                          {cfg.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!unlocked && !canAfford}
                      onClick={() => onSelectOrBuySpecial(id)}
                      className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-400/50 cursor-default'
                          : unlocked
                            ? 'bg-slate-100 hover:bg-white text-slate-950 cursor-pointer'
                            : canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                              : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {selected ? (
                        <>
                          <Check className="w-4 h-4" />
                          Equipado
                        </>
                      ) : unlocked ? (
                        'Equipar Poder'
                      ) : (
                        <>
                          <Lock className="w-4 h-4" />
                          Desbloquear · {cfg.cost.toLocaleString('pt-BR')} XP
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer: Discreet Progress Reset + Mobile Launch */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-800 bg-[#081020] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-rose-300 hover:bg-rose-950/35 border border-transparent hover:border-rose-500/30 inline-flex items-center justify-center sm:justify-start gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Resetar Progresso
          </button>

          <button
            type="button"
            onClick={onPlayNow}
            className="sm:hidden w-full min-h-[48px] rounded-xl bg-sky-500 active:scale-[0.98] text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Decolar Agora
          </button>
        </div>
      </div>

      {/* Confirmation Dialog for Resetar Progresso */}
      {confirmReset && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#030711]/90"
          role="alertdialog"
          aria-modal="true"
          aria-label="Confirmar reset de progresso"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#0B1528] border border-rose-500/45 p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.75)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <h3
                  className="text-lg font-extrabold text-white leading-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  RESETAR PROGRESSO?
                </h3>
                <p className="text-xs text-rose-300/90 mt-0.5">Ação permanente</p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 mt-4 leading-relaxed">
              Todo o XP acumulado, upgrades, naves, armas, poderes desbloqueados e recordes serão apagados para começar do zero.
            </p>

            <div className="grid grid-cols-2 gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#11203B] hover:bg-[#192D52] border border-slate-700 text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                Confirmar Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatMeter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] mb-1">
        <span className="text-slate-400">{label}</span>
        <span className="font-mono tabular-nums text-slate-300">{value}/10</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{ width: `${Math.min(100, value * 10)}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
