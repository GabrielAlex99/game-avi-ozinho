import { useEffect, useState } from 'react';
import { Pause, Volume2, VolumeX } from 'lucide-react';
import { GAME_MODES, SPECIALS, WEAPON_MODES } from '../game/config';
import { formatDurationMs } from '../game/progression';
import type { HudSnapshot } from '../game/types';
import { SpecialIconSvg, XpOrbIcon } from './ShipSvg';

interface HudOverlayProps {
  hud: HudSnapshot;
  muted: boolean;
  onTriggerSpecial: () => void;
  onPause: () => void;
  onToggleMute: () => void;
}

export function HudOverlay({
  hud,
  muted,
  onTriggerSpecial,
  onPause,
  onToggleMute,
}: HudOverlayProps) {
  const hpPercent = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const [ghostHp, setGhostHp] = useState(hpPercent);

  useEffect(() => {
    if (hpPercent >= ghostHp) {
      setGhostHp(hpPercent);
      return;
    }
    const t = window.setTimeout(() => setGhostHp(hpPercent), 220);
    return () => window.clearTimeout(t);
  }, [hpPercent, ghostHp]);

  const specialCfg = SPECIALS[hud.specialId];
  const modeCfg = GAME_MODES[hud.gameMode];
  const isSpecialReady = hud.specialCharge >= 0.999 && hud.specialActiveRemaining <= 0;
  const isSpecialActive = hud.specialActiveRemaining > 0;
  const ringProgress = isSpecialActive ? hud.specialActiveRemaining : hud.specialCharge;
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(1, ringProgress)));

  const hpBarColor =
    hpPercent > 50 ? '#34D399' : hpPercent > 26 ? '#F59E0B' : '#F43F5E';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Cluster */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Vitality Bar & XP */}
        <div className="flex flex-col gap-1.5 min-w-[122px] sm:min-w-[180px]">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-300 hud-stroke">
              Vida
            </span>
            <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-white hud-stroke">
              {hud.hp}/{hud.maxHp}
            </span>
          </div>
          <div className="relative h-2.5 sm:h-3 rounded-sm bg-[#060D1A]/85 border border-slate-600/70 overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-rose-400/60 transition-[width] duration-300"
              style={{ width: `${ghostHp}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 transition-[width] duration-100"
              style={{ width: `${hpPercent}%`, backgroundColor: hpBarColor }}
            />
          </div>

          <div className="flex items-center gap-1.5 mt-0.5">
            <XpOrbIcon className="w-3.5 h-3.5" />
            <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-amber-300 hud-stroke">
              +{hud.runXp.toLocaleString('pt-BR')} XP
            </span>
          </div>

          {hud.comboCount > 0 && (
            <div className="flex items-center gap-1.5 mt-0.5 font-mono tabular-nums text-xs font-extrabold hud-stroke">
              <span className="text-amber-300">
                COMBO x{hud.comboMultiplier.toFixed(1)}
              </span>
              <span className="text-slate-300 text-[11px]">
                ({hud.comboCount})
              </span>
              {hud.grazeCount > 0 && (
                <span className="text-sky-300 text-[11px]">
                  · {hud.grazeCount} RASP.
                </span>
              )}
            </div>
          )}
        </div>

        {/* Top-Center: Subtle Mode Indicator + Primary Metric (Stopwatch in Boss Rush, Score otherwise) */}
        <div className="flex flex-col items-center text-center min-w-0">
          <div
            className="text-[10px] font-extrabold tracking-widest uppercase hud-stroke whitespace-nowrap"
            style={{ color: modeCfg.accentColor }}
            data-testid="hud-mode-label"
          >
            {hud.gameMode === 'bossRush'
              ? `BOSS RUSH · CHEFE ${hud.bossRushStage}/${hud.bossRushTotal}`
              : modeCfg.shortName}
          </div>

          {hud.gameMode === 'bossRush' ? (
            <>
              <div
                className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums leading-none text-white hud-stroke mt-0.5"
                aria-label={`Cronômetro ${formatDurationMs(hud.elapsedMs)}`}
                data-testid="boss-rush-stopwatch"
              >
                {formatDurationMs(hud.elapsedMs)}
              </div>
              <div className="text-[11px] font-bold tracking-wider uppercase text-slate-300 hud-stroke mt-0.5 whitespace-nowrap font-mono tabular-nums">
                {hud.score.toLocaleString('pt-BR')} PTS · {hud.biomeName}
              </div>
            </>
          ) : (
            <>
              <div
                className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums leading-none text-white hud-stroke mt-0.5"
                aria-label={`Pontuação ${hud.score}`}
              >
                {hud.score.toLocaleString('pt-BR')}
              </div>
              <div className="text-[11px] font-bold tracking-wider uppercase text-sky-300 hud-stroke mt-0.5 whitespace-nowrap">
                Onda {hud.wave} · {hud.biomeName}
              </div>
            </>
          )}
        </div>

        {/* Top-Right: Mute & Pause square buttons */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Ativar som' : 'Silenciar som'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#071124]/85 border border-slate-700/80 text-slate-200 hover:border-sky-400/70 transition-colors cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-5 h-5 text-slate-400" />
            ) : (
              <Volume2 className="w-5 h-5 text-sky-300" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pausar jogo"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#071124]/85 border border-slate-700/80 text-slate-100 hover:border-sky-400/70 transition-colors cursor-pointer"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Dedicated Boss Health Bar with Phase 2 & Destructible Turret Cues */}
      {hud.boss && (
        <div className="mx-auto w-full max-w-md mt-1 mb-auto px-2">
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs sm:text-sm font-extrabold tracking-wider uppercase text-rose-300 hud-stroke truncate">
                {hud.boss.name}
              </span>
              {hud.boss.phase >= 2 && (
                <span className="text-[10px] font-extrabold tracking-wider uppercase text-orange-300 hud-stroke whitespace-nowrap">
                  · FASE 2
                </span>
              )}
              {hud.boss.intactTurrets > 0 && (
                <span className="text-[10px] font-bold tracking-wider uppercase text-amber-300 hud-stroke whitespace-nowrap">
                  · {hud.boss.intactTurrets}{' '}
                  {hud.boss.intactTurrets === 1 ? 'TORRE' : 'TORRES'}
                </span>
              )}
            </div>
            <span className="font-mono tabular-nums text-xs font-bold text-white hud-stroke whitespace-nowrap">
              {hud.boss.hp.toLocaleString('pt-BR')} / {hud.boss.maxHp.toLocaleString('pt-BR')}
            </span>
          </div>
          <div className="h-3 rounded-sm bg-[#060D1A]/90 border border-rose-500/60 overflow-hidden">
            <div
              className={`h-full transition-[width] duration-100 ${
                hud.boss.phase >= 2 ? 'bg-orange-500' : 'bg-rose-500'
              }`}
              style={{
                width: `${Math.max(0, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100)}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Brief Transient Wave or Boss Warning Banner */}
      {(hud.bossWarning || hud.waveBanner) &&
        (!hud.boss || hud.waveBanner?.includes('FASE 2')) && (
          <div className="mx-auto my-auto text-center">
            <div
              className={`text-xl sm:text-3xl font-extrabold tracking-widest uppercase hud-stroke ${
                hud.bossWarning || hud.waveBanner?.includes('FASE 2')
                  ? 'text-rose-400'
                  : 'text-sky-200'
              }`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {hud.bossWarning ?? hud.waveBanner}
            </div>
          </div>
        )}

      {/* Bottom Perimeter: Quiet Active Buff Timers (Left) + Ergonomic Special Button (Right) */}
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1 text-xs font-mono tabular-nums font-bold">
          {hud.upgradesDisabled && (
            <span className="text-amber-300 hud-stroke" data-testid="pure-survival-note">
              SEM UPGRADES · +50% XP
            </span>
          )}
          {hud.buffs.activeCards.length > 0 && (
            <span className="text-emerald-300 hud-stroke">
              {hud.buffs.activeCards.length}{' '}
              {hud.buffs.activeCards.length === 1 ? 'CARTA TÁTICA' : 'CARTAS TÁTICAS'}
            </span>
          )}
          {hud.buffs.quickShield && (
            <span className="text-sky-300 hud-stroke">ESCUDO RÁPIDO ATIVO</span>
          )}
          {hud.buffs.overdriveTimer > 0 && (
            <span className="text-amber-300 hud-stroke">
              SOBRECARGA {hud.buffs.overdriveTimer.toFixed(1)}s
            </span>
          )}
          {hud.buffs.magnetTimer > 0 && (
            <span className="text-violet-300 hud-stroke">
              ÍMÃ GLOBAL {hud.buffs.magnetTimer.toFixed(1)}s
            </span>
          )}
          {hud.buffs.tempWeaponMode && hud.buffs.tempWeaponTimer > 0 && (
            <span className="text-teal-300 hud-stroke">
              {WEAPON_MODES[hud.buffs.tempWeaponMode].name.toUpperCase()}{' '}
              {hud.buffs.tempWeaponTimer.toFixed(1)}s
            </span>
          )}
        </div>

        <div className="flex flex-col items-center gap-1 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            disabled={!isSpecialReady}
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerSpecial();
            }}
            aria-label={`Ativar poder especial ${specialCfg.name} (${Math.round(hud.specialCharge * 100)}%)`}
            className={`relative w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full flex items-center justify-center transition-transform ${
              isSpecialReady
                ? 'bg-[#0E1F3D]/95 scale-105 cursor-pointer active:scale-95 shadow-[0_0_24px_rgba(56,189,248,0.45)]'
                : 'bg-[#071124]/85 cursor-default'
            }`}
          >
            <svg
              className="absolute inset-0 w-full h-full -rotate-90"
              viewBox="0 0 64 64"
              aria-hidden="true"
            >
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="rgba(51, 65, 85, 0.7)"
                strokeWidth="4.5"
              />
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke={
                  isSpecialActive
                    ? '#F8FAFC'
                    : isSpecialReady
                      ? specialCfg.accentColor
                      : '#38BDF8'
                }
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>

            <SpecialIconSvg
              specialId={hud.specialId}
              className={`w-7 h-7 transition-opacity ${isSpecialReady || isSpecialActive ? 'opacity-100' : 'opacity-55'}`}
            />
          </button>

          <span className="text-[11px] font-mono tabular-nums font-bold tracking-wide text-slate-200 hud-stroke whitespace-nowrap">
            {isSpecialActive
              ? 'ATIVO'
              : isSpecialReady
                ? 'PRONTO · ESPAÇO'
                : `${Math.round(hud.specialCharge * 100)}%`}
          </span>
        </div>
      </div>
    </div>
  );
}
