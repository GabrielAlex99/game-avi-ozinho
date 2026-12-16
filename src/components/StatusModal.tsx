import { Home, Play, RotateCcw, Trophy, Wrench } from 'lucide-react';
import { DIFFICULTIES, GAME_MODES } from '../game/config';
import { formatDurationMs } from '../game/progression';
import type { GameModeId, RunSummary } from '../game/types';
import { XpOrbIcon } from './ShipSvg';

interface PauseModalProps {
  gameMode: GameModeId;
  wave: number;
  bossRushStage: number;
  bossRushTotal: number;
  elapsedMs: number;
  score: number;
  runXp: number;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  gameMode,
  wave,
  bossRushStage,
  bossRushTotal,
  elapsedMs,
  score,
  runXp,
  onResume,
  onRestart,
  onReturnTitle,
}: PauseModalProps) {
  const modeCfg = GAME_MODES[gameMode];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#040914]/82"
      role="dialog"
      aria-modal="true"
      aria-label="Jogo Pausado"
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#0B1528] border border-slate-700/80 p-6 shadow-[0_24px_64px_rgba(0,0,0,0.65)]">
        <div className="text-center">
          <div
            className="text-[11px] font-bold tracking-widest uppercase"
            style={{ color: modeCfg.accentColor }}
          >
            {modeCfg.name}
          </div>
          <h2
            className="text-3xl font-extrabold tracking-wide text-white mt-0.5"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            PAUSADO
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-2 my-5 text-center">
          {gameMode === 'bossRush' ? (
            <>
              <div className="p-2.5 rounded-xl bg-[#071020] border border-slate-800">
                <div className="text-[11px] text-slate-400">Chefe</div>
                <div className="font-mono tabular-nums text-base font-bold text-rose-300 mt-0.5">
                  {bossRushStage}/{bossRushTotal}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#071020] border border-slate-800">
                <div className="text-[11px] text-slate-400">Tempo</div>
                <div className="font-mono tabular-nums text-base font-bold text-white mt-0.5">
                  {formatDurationMs(elapsedMs)}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="p-2.5 rounded-xl bg-[#071020] border border-slate-800">
                <div className="text-[11px] text-slate-400">Onda</div>
                <div className="font-mono tabular-nums text-base font-bold text-white mt-0.5">
                  {wave}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#071020] border border-slate-800">
                <div className="text-[11px] text-slate-400">Pontos</div>
                <div className="font-mono tabular-nums text-base font-bold text-sky-300 mt-0.5">
                  {score.toLocaleString('pt-BR')}
                </div>
              </div>
            </>
          )}
          <div className="p-2.5 rounded-xl bg-[#071020] border border-slate-800">
            <div className="text-[11px] text-slate-400">XP</div>
            <div className="font-mono tabular-nums text-base font-bold text-amber-300 mt-0.5">
              +{runXp.toLocaleString('pt-BR')}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Continuar
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#11203B] hover:bg-[#192D52] border border-slate-700 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reiniciar Missão
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-transparent hover:bg-slate-800/70 border border-slate-800 text-slate-300 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Menu Principal
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  summary: RunSummary;
  onPlayAgain: () => void;
  onOpenHangar: () => void;
  onReturnTitle: () => void;
}

export function GameOverModal({
  summary,
  onPlayAgain,
  onOpenHangar,
  onReturnTitle,
}: GameOverModalProps) {
  const diff = DIFFICULTIES[summary.difficultyId];
  const modeCfg = GAME_MODES[summary.gameMode];
  const effectiveXpMult = Number((diff.xpMultiplier * modeCfg.xpBonusMult).toFixed(2));

  let previousRecordText = 'Nenhum';
  let currentRecordText = '';
  let newBestLabel = 'Novo Recorde Alcançado!';

  if (summary.gameMode === 'bossRush') {
    previousRecordText =
      summary.previousBestTimeMs !== null ? formatDurationMs(summary.previousBestTimeMs) : 'Nenhum';
    currentRecordText =
      summary.bestTimeMs !== null ? formatDurationMs(summary.bestTimeMs) : 'Sem conclusão';
    newBestLabel = 'Novo Recorde de Tempo no Boss Rush!';
  } else if (summary.gameMode === 'pureSurvival') {
    previousRecordText =
      summary.previousBestWave > 0 ? `Onda ${summary.previousBestWave}` : 'Nenhum';
    currentRecordText = `Onda ${summary.bestWave}`;
    newBestLabel = 'Novo Recorde de Onda na Sobrevivência Pura!';
  } else {
    previousRecordText =
      summary.previousBestScore > 0
        ? `${summary.previousBestScore.toLocaleString('pt-BR')} pts`
        : 'Nenhum';
    currentRecordText = `${summary.bestScore.toLocaleString('pt-BR')} pts`;
    newBestLabel = 'Novo Recorde no Modo Arcade!';
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#040914]/88"
      role="dialog"
      aria-modal="true"
      aria-label={summary.victory ? 'Vitória na Missão' : 'Fim de Missão'}
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto hangar-scroll rounded-2xl bg-[#0B1528] border border-slate-700/80 p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.68)]">
        <div className="text-center">
          <div
            className="text-xs font-bold tracking-widest uppercase"
            style={{ color: summary.victory ? '#34D399' : modeCfg.accentColor }}
          >
            {modeCfg.name} · {diff.name} ({effectiveXpMult}x XP)
          </div>
          <h2
            className={`text-3xl sm:text-4xl font-extrabold tracking-wide mt-1 ${
              summary.victory ? 'text-emerald-300' : 'text-white'
            }`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {summary.victory ? 'VITÓRIA TOTAL!' : 'FIM DE MISSÃO'}
          </h2>
          {summary.isNewBest && (
            <div className="mt-1.5 inline-flex items-center justify-center gap-1.5 text-xs font-extrabold tracking-wide text-amber-300">
              <Trophy className="w-3.5 h-3.5" />
              {newBestLabel}
            </div>
          )}
        </div>

        {/* Mode-tailored Headline 3-Metric Row */}
        <div className="grid grid-cols-3 gap-2 my-4 text-center">
          {summary.gameMode === 'bossRush' ? (
            <>
              <div className="p-2.5 sm:p-3 rounded-xl bg-[#071020] border border-slate-800">
                <div className="text-[11px] text-slate-400">Tempo</div>
                <div className="font-mono tabular-nums text-base sm:text-lg font-bold text-white mt-0.5">
                  {formatDurationMs(summary.elapsedMs)}
                </div>
              </div>
              <div className="p-2.5 sm:p-3 rounded-xl bg-[#071020] border border-slate-800">
                <div className="text-[11px] text-slate-400">Chefes</div>
                <div className="font-mono tabular-nums text-base sm:text-lg font-bold text-rose-300 mt-0.5">
                  {summary.bossesDefeated}/3
                </div>
              </div>
            </>
          ) : summary.gameMode === 'pureSurvival' ? (
            <>
              <div className="p-2.5 sm:p-3 rounded-xl bg-[#071020] border border-amber-500/30">
                <div className="text-[11px] text-slate-400">Onda</div>
                <div className="font-mono tabular-nums text-base sm:text-lg font-bold text-amber-300 mt-0.5">
                  {summary.wave}
                </div>
              </div>
              <div className="p-2.5 sm:p-3 rounded-xl bg-[#071020] border border-slate-800">
                <div className="text-[11px] text-slate-400">Pontuação</div>
                <div className="font-mono tabular-nums text-base sm:text-lg font-bold text-white mt-0.5">
                  {summary.score.toLocaleString('pt-BR')}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="p-2.5 sm:p-3 rounded-xl bg-[#071020] border border-slate-800">
                <div className="text-[11px] text-slate-400">Pontuação</div>
                <div className="font-mono tabular-nums text-base sm:text-lg font-bold text-white mt-0.5">
                  {summary.score.toLocaleString('pt-BR')}
                </div>
              </div>
              <div className="p-2.5 sm:p-3 rounded-xl bg-[#071020] border border-slate-800">
                <div className="text-[11px] text-slate-400">Onda</div>
                <div className="font-mono tabular-nums text-base sm:text-lg font-bold text-sky-300 mt-0.5">
                  {summary.wave}
                </div>
              </div>
            </>
          )}

          <div className="p-2.5 sm:p-3 rounded-xl bg-[#071020] border border-amber-500/30">
            <div className="text-[11px] text-amber-200/80">XP Total</div>
            <div className="font-mono tabular-nums text-base sm:text-lg font-bold text-amber-300 mt-0.5 inline-flex items-center justify-center gap-1">
              <XpOrbIcon className="w-3.5 h-3.5" />+{summary.runXp.toLocaleString('pt-BR')}
            </div>
          </div>
        </div>

        {/* Boss Rush Victory XP Bonus Callout */}
        {summary.bossRushBonusXp > 0 && (
          <div className="mb-3 px-3 py-2 rounded-xl bg-emerald-950/45 border border-emerald-500/40 flex items-center justify-between text-xs">
            <span className="font-semibold text-emerald-200">Bônus de Vitória Boss Rush</span>
            <span className="font-mono tabular-nums font-bold text-emerald-300">
              +{summary.bossRushBonusXp.toLocaleString('pt-BR')} XP
            </span>
          </div>
        )}

        {/* Record Comparison & Detailed Combat Telemetry */}
        <div className="rounded-xl bg-[#071020]/90 border border-slate-800/90 px-3.5 py-2.5 mb-5 space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800/80">
            <span className="text-slate-400">Recorde anterior ({modeCfg.name})</span>
            <span className="font-mono tabular-nums font-semibold text-slate-300">
              {previousRecordText}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800/80">
            <span className="text-slate-400">Recorde atual</span>
            <span
              className={`font-mono tabular-nums font-bold ${
                summary.isNewBest ? 'text-amber-300' : 'text-white'
              }`}
            >
              {currentRecordText}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 pt-0.5 text-slate-400">
            <span>
              Inimigos:{' '}
              <strong className="text-slate-200 font-mono tabular-nums">
                {summary.enemiesDefeated}
              </strong>
            </span>
            <span className="text-right">
              Chefes:{' '}
              <strong className="text-rose-300 font-mono tabular-nums">
                {summary.bossesDefeated}
              </strong>
            </span>
            <span>
              Combo máx.:{' '}
              <strong className="text-amber-300 font-mono tabular-nums">
                {summary.maxCombo}
              </strong>
            </span>
            <span className="text-right">
              Raspões:{' '}
              <strong className="text-sky-300 font-mono tabular-nums">
                {summary.grazeCount}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Jogar Novamente
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenHangar}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#11203B] hover:bg-[#192D52] border border-slate-700 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Wrench className="w-4 h-4 text-amber-400" />
              Hangar
            </button>

            <button
              type="button"
              onClick={onReturnTitle}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-transparent hover:bg-slate-800/70 border border-slate-800 text-slate-300 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
