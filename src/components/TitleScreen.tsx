import { Crosshair, Flame, Play, Skull, Volume2, VolumeX, Wrench } from 'lucide-react';
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  GAME_MODES,
  GAME_MODE_ORDER,
  SHIPS,
  SPECIALS,
} from '../game/config';
import { formatDurationMs } from '../game/progression';
import type { DifficultyId, GameModeId, SaveData } from '../game/types';
import { ShipPreviewSvg, SpecialIconSvg, TitleEmblemSvg, XpOrbIcon } from './ShipSvg';

interface TitleScreenProps {
  save: SaveData;
  onSelectMode: (id: GameModeId) => void;
  onSelectDifficulty: (id: DifficultyId) => void;
  onStart: () => void;
  onOpenHangar: () => void;
  onToggleMute: () => void;
}

function ModeIcon({ modeId, color }: { modeId: GameModeId; color: string }) {
  if (modeId === 'bossRush') {
    return <Skull className="w-4 h-4 shrink-0" style={{ color }} />;
  }
  if (modeId === 'pureSurvival') {
    return <Flame className="w-4 h-4 shrink-0" style={{ color }} />;
  }
  return <Crosshair className="w-4 h-4 shrink-0" style={{ color }} />;
}

function formatModeRecord(modeId: GameModeId, save: SaveData): string {
  if (modeId === 'arcade') {
    return save.modeRecords.arcadeBestScore > 0
      ? `Recorde ${save.modeRecords.arcadeBestScore.toLocaleString('pt-BR')} pts`
      : 'Sem recorde';
  }
  if (modeId === 'bossRush') {
    return save.modeRecords.bossRushBestTimeMs !== null
      ? `Melhor ${formatDurationMs(save.modeRecords.bossRushBestTimeMs)}`
      : 'Sem tempo';
  }
  return save.modeRecords.survivalBestWave > 0
    ? `Recorde Onda ${save.modeRecords.survivalBestWave}`
    : 'Sem recorde';
}

export function TitleScreen({
  save,
  onSelectMode,
  onSelectDifficulty,
  onStart,
  onOpenHangar,
  onToggleMute,
}: TitleScreenProps) {
  const activeMode = GAME_MODES[save.selectedMode];
  const activeDiff = DIFFICULTIES[save.selectedDifficulty];
  const activeShip = SHIPS[save.selectedShip];
  const activeSpecial = SPECIALS[save.selectedSpecial];
  const effectiveXpMult = Number((activeDiff.xpMultiplier * activeMode.xpBonusMult).toFixed(2));
  const activeRecordLabel = formatModeRecord(save.selectedMode, save);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-3.5 sm:p-7 lg:p-9 pointer-events-none">
      {/* Top utility bar: quiet XP / Active Mode Record + Mute toggle */}
      <div className="flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-slate-200 pointer-events-auto min-w-0">
          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-bold text-amber-300 shrink-0">
            <XpOrbIcon className="w-4 h-4" />
            {save.xp.toLocaleString('pt-BR')} XP
          </span>
          <span aria-hidden="true" className="text-slate-500 shrink-0">
            ·
          </span>
          <span className="text-slate-300 font-mono tabular-nums truncate">
            {activeRecordLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={save.muted ? 'Ativar som' : 'Silenciar som'}
          className="pointer-events-auto min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#0A1428]/90 border border-slate-700/70 text-slate-200 hover:text-white hover:border-sky-400/60 transition-colors cursor-pointer shrink-0"
        >
          {save.muted ? (
            <VolumeX className="w-5 h-5 text-slate-400" />
          ) : (
            <Volume2 className="w-5 h-5 text-sky-400" />
          )}
        </button>
      </div>

      {/* Main content zone — scrollable safety on compact phones, anchored cleanly on desktop */}
      <div className="flex-1 min-h-0 overflow-y-auto hangar-scroll flex flex-col justify-end sm:justify-center py-2">
        <div className="w-full max-w-md lg:max-w-[470px] pointer-events-auto">
          <div className="mb-3 sm:mb-4 max-w-[260px] sm:max-w-[330px]">
            <TitleEmblemSvg />
          </div>

          {/* Equipped Loadout Quiet Summary */}
          <div className="flex items-center gap-2.5 mb-3 px-3 py-2 rounded-xl bg-[#0A1428]/90 border border-slate-800/90">
            <ShipPreviewSvg shipId={save.selectedShip} className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-semibold text-slate-100 truncate">
                  {activeShip.name}
                </span>
                {save.selectedMode === 'pureSurvival' && (
                  <span className="text-[10px] font-bold tracking-wider uppercase text-amber-300 shrink-0">
                    · Base
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 min-w-0">
                <span className="shrink-0">{activeShip.role}</span>
                <span aria-hidden="true" className="shrink-0">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-slate-300 min-w-0 truncate">
                  <SpecialIconSvg specialId={save.selectedSpecial} className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{activeSpecial.name}</span>
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenHangar}
              className="min-h-[38px] px-2.5 text-xs font-semibold text-sky-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Trocar
            </button>
          </div>

          {/* Game Mode Selector (3 Modes) — directly above Difficulty */}
          <div className="mb-3" role="radiogroup" aria-label="Modo de Jogo">
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase shrink-0">
                Modo de Jogo
              </span>
              <span
                className="text-[11px] font-semibold truncate"
                style={{ color: activeMode.accentColor }}
              >
                {activeMode.id === 'pureSurvival'
                  ? `Multiplicador total ${effectiveXpMult}x XP`
                  : activeMode.id === 'bossRush'
                    ? '3 Chefes · Cronômetro'
                    : 'Progressão Clássica'}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              {GAME_MODE_ORDER.map((id) => {
                const cfg = GAME_MODES[id];
                const selected = save.selectedMode === id;
                const recordText = formatModeRecord(id, save);
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    data-mode={id}
                    aria-checked={selected}
                    onClick={() => onSelectMode(id)}
                    className={`w-full min-h-[54px] px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      selected
                        ? 'bg-[#112240] text-white'
                        : 'bg-[#091224]/90 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                    style={
                      selected
                        ? {
                            borderColor: cfg.accentColor,
                            boxShadow: `0 0 0 1px ${cfg.accentColor}55`,
                          }
                        : undefined
                    }
                  >
                    <div
                      className="w-8 h-8 rounded-lg bg-[#071020] border flex items-center justify-center shrink-0"
                      style={{ borderColor: selected ? `${cfg.accentColor}88` : 'rgba(30,41,59,0.9)' }}
                    >
                      <ModeIcon modeId={id} color={cfg.accentColor} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-bold leading-tight text-white truncate">
                          {cfg.name}
                        </span>
                        <span
                          className="text-[11px] font-mono tabular-nums font-semibold shrink-0"
                          style={{ color: selected ? cfg.accentColor : '#94A3B8' }}
                        >
                          {recordText}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 leading-snug truncate mt-0.5">
                        {cfg.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty Selector (4 levels) */}
          <div className="mb-3.5" role="radiogroup" aria-label="Dificuldade">
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase shrink-0">
                Dificuldade
              </span>
              <span className="text-[11px] font-medium text-slate-300 truncate">
                {activeDiff.summary}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
              {DIFFICULTY_ORDER.map((id) => {
                const cfg = DIFFICULTIES[id];
                const selected = save.selectedDifficulty === id;
                const modeMult = Number((cfg.xpMultiplier * activeMode.xpBonusMult).toFixed(2));
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onSelectDifficulty(id)}
                    className={`min-h-[46px] px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-center ${
                      selected
                        ? 'bg-[#112240] border-sky-400 text-white shadow-[0_0_0_1px_rgba(56,189,248,0.4)]'
                        : 'bg-[#091224]/90 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    <span className="text-xs sm:text-sm font-bold leading-tight whitespace-nowrap">
                      {cfg.name}
                    </span>
                    <span
                      className="text-[11px] font-mono tabular-nums font-semibold mt-0.5 whitespace-nowrap"
                      style={{ color: cfg.accentColor }}
                    >
                      {modeMult}x XP
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="flex-1 min-h-[48px] sm:min-h-[52px] px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 active:scale-[0.98] text-slate-950 font-bold text-base tracking-wide flex items-center justify-center gap-2 transition-all shadow-[0_8px_24px_rgba(14,165,233,0.32)] whitespace-nowrap cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              Decolar
            </button>

            <button
              type="button"
              onClick={onOpenHangar}
              className="min-h-[48px] sm:min-h-[52px] px-4 sm:px-5 py-2.5 rounded-xl bg-[#0D1A33] hover:bg-[#15284A] active:scale-[0.98] border border-slate-700 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Wrench className="w-4 h-4 text-amber-400" />
              Hangar
            </button>
          </div>
        </div>
      </div>

      {/* Bottom single-line flat control hint */}
      <div className="shrink-0 pt-1 text-center sm:text-left text-[11px] sm:text-xs text-slate-400/90 tracking-wide whitespace-nowrap overflow-hidden text-ellipsis">
        <span className="sm:hidden">Arraste para mover · Tiro automático · Toque no especial</span>
        <span className="hidden sm:inline">
          WASD / Mouse Mover · Tiro Automático · Espaço Especial · P Pausar
        </span>
      </div>
    </div>
  );
}
