import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './game/audio';
import { BIOMES, BOSS_RUSH_BIOMES, GAME_MODES } from './game/config';
import { GameEngine } from './game/engine';
import {
  applyRunResultToSave,
  computePlayerStats,
  loadSaveData,
  persistSaveData,
  purchaseUpgrade,
  resetSaveData,
  unlockOrSelectShip,
  unlockOrSelectSpecial,
  unlockOrSelectWeapon,
} from './game/progression';
import type {
  DifficultyId,
  GameModeId,
  GameState,
  HudSnapshot,
  RoguelikeCardId,
  RunSummary,
  SaveData,
  ShipId,
  SpecialId,
  UpgradeId,
  WeaponModeId,
} from './game/types';
import { HangarModal } from './components/HangarModal';
import { HudOverlay } from './components/HudOverlay';
import { RoguelikeCardModal } from './components/RoguelikeCardModal';
import { GameOverModal, PauseModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';

function createInitialHud(save: SaveData): HudSnapshot {
  const stats = computePlayerStats(save, save.selectedMode);
  return {
    gameMode: save.selectedMode,
    elapsedMs: 0,
    bossRushStage: 1,
    bossRushTotal: BOSS_RUSH_BIOMES.length,
    upgradesDisabled: save.selectedMode === 'pureSurvival',
    cardOfferContext: null,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    score: 0,
    wave: 1,
    biomeName:
      save.selectedMode === 'bossRush' ? BIOMES[BOSS_RUSH_BIOMES[0]].name : BIOMES.ocean.name,
    runXp: 0,
    totalXp: save.xp,
    specialCharge: 0.45,
    specialActiveRemaining: 0,
    specialId: save.selectedSpecial,
    activeWeapon: save.selectedWeapon,
    comboCount: 0,
    comboMultiplier: 1,
    grazeCount: 0,
    buffs: {
      quickShield: false,
      overdriveTimer: 0,
      magnetTimer: 0,
      tempWeaponMode: null,
      tempWeaponTimer: 0,
      activeCards: [],
    },
    boss: null,
    bossWarning: null,
    waveBanner: null,
  };
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [gameState, setGameState] = useState<GameState>('title');
  const [hud, setHud] = useState<HudSnapshot>(() => createInitialHud(loadSaveData()));
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [cardChoices, setCardChoices] = useState<RoguelikeCardId[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const saveRef = useRef<SaveData>(save);
  const gameStateRef = useRef<GameState>(gameState);

  saveRef.current = save;
  gameStateRef.current = gameState;

  const commitSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      saveRef.current = next;
      persistSaveData(next);
      engineRef.current?.syncSave(next);
      return next;
    });
  }, []);

  const handleStart = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiClick(true);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setRunSummary(null);
    setCardChoices([]);
    document.body.dataset.state = 'playing';
    setGameState('playing');
    engineRef.current?.startNewRun(saveRef.current);
  }, []);

  const handleGameOver = useCallback(
    (summary: RunSummary) => {
      commitSave((prev) => applyRunResultToSave(prev, summary));
      setRunSummary(summary);
      setCardChoices([]);
      document.body.dataset.state = 'gameover';
      setGameState('gameover');
    },
    [commitSave],
  );

  const handleStateRequest = useCallback((next: GameState) => {
    document.body.dataset.state = next;
    setGameState(next);
    engineRef.current?.setState(next);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    soundEngine.setMuted(saveRef.current.muted);

    const engine = new GameEngine(canvas, saveRef.current, {
      onHudUpdate: (snap) => setHud(snap),
      onGameOver: (summary) => handleGameOver(summary),
      onStateRequest: (next) => handleStateRequest(next),
      onCardChoices: (cards) => setCardChoices(cards),
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    const modeParam = params.get('mode');
    if (modeParam && modeParam in GAME_MODES) {
      const forcedMode = modeParam as GameModeId;
      const updated = { ...saveRef.current, selectedMode: forcedMode };
      saveRef.current = updated;
      setSave(updated);
      engine.syncSave(updated);
    }

    if (params.get('autostart') === '1') {
      document.body.dataset.state = 'playing';
      setGameState('playing');
      engine.startNewRun(saveRef.current);
    } else {
      document.body.dataset.state = 'title';
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleGameOver, handleStateRequest]);

  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'KeyM') {
        commitSave((prev) => ({ ...prev, muted: !prev.muted }));
        return;
      }
      if (gameStateRef.current === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' && e.code === 'Space') return;
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [commitSave, handleStart]);

  const handleSelectMode = (id: GameModeId) => {
    soundEngine.unlock();
    soundEngine.playUiClick(false);
    commitSave((prev) => ({ ...prev, selectedMode: id }));
  };

  const handleSelectDifficulty = (id: DifficultyId) => {
    soundEngine.unlock();
    soundEngine.playUiClick(false);
    commitSave((prev) => ({ ...prev, selectedDifficulty: id }));
  };

  const handleToggleMute = () => {
    commitSave((prev) => {
      const nextMuted = !prev.muted;
      soundEngine.setMuted(nextMuted);
      if (!nextMuted) {
        soundEngine.unlock();
        soundEngine.playUiClick(false);
      }
      return { ...prev, muted: nextMuted };
    });
  };

  const handleOpenHangar = () => {
    soundEngine.unlock();
    soundEngine.playUiClick(false);
    engineRef.current?.setState('hangar');
    setGameState('hangar');
  };

  const handleCloseHangar = () => {
    soundEngine.playUiClick(false);
    engineRef.current?.setState('title');
    setGameState('title');
  };

  const handleResetProgress = () => {
    soundEngine.playUiClick(false);
    const fresh = resetSaveData(true, saveRef.current.muted);
    saveRef.current = fresh;
    setSave(fresh);
    setHud(createInitialHud(fresh));
    engineRef.current?.syncSave(fresh);
  };

  const handleSelectCard = (cardId: RoguelikeCardId) => {
    soundEngine.unlock();
    setCardChoices([]);
    document.body.dataset.state = 'playing';
    setGameState('playing');
    engineRef.current?.selectRoguelikeCard(cardId);
  };

  const handleReturnTitleFromPause = () => {
    soundEngine.playUiClick(false);
    const collected = engineRef.current?.getRunXp() ?? 0;
    if (collected > 0) {
      commitSave((prev) => ({ ...prev, xp: prev.xp + collected }));
    }
    engineRef.current?.setState('title');
    setGameState('title');
  };

  const handleSelectOrBuyShip = (shipId: ShipId) => {
    soundEngine.unlock();
    const res = unlockOrSelectShip(saveRef.current, shipId);
    if (res.ok) {
      soundEngine.playUiClick(true);
      commitSave(() => res.next);
    }
  };

  const handleBuyUpgrade = (upgradeId: UpgradeId) => {
    soundEngine.unlock();
    const res = purchaseUpgrade(saveRef.current, upgradeId);
    if (res.ok) {
      soundEngine.playUiClick(true);
      commitSave(() => res.next);
    }
  };

  const handleSelectOrBuyWeapon = (weaponId: WeaponModeId) => {
    soundEngine.unlock();
    const res = unlockOrSelectWeapon(saveRef.current, weaponId);
    if (res.ok) {
      soundEngine.playUiClick(true);
      commitSave(() => res.next);
    }
  };

  const handleSelectOrBuySpecial = (specialId: SpecialId) => {
    soundEngine.unlock();
    const res = unlockOrSelectSpecial(saveRef.current, specialId);
    if (res.ok) {
      soundEngine.playUiClick(true);
      commitSave(() => res.next);
    }
  };

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#060D1A]">
      <div className="fixed inset-0 z-0">
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          className="block w-full h-full"
        />
      </div>

      {gameState === 'title' && (
        <TitleScreen
          save={save}
          onSelectMode={handleSelectMode}
          onSelectDifficulty={handleSelectDifficulty}
          onStart={handleStart}
          onOpenHangar={handleOpenHangar}
          onToggleMute={handleToggleMute}
        />
      )}

      {gameState === 'hangar' && (
        <HangarModal
          save={save}
          onSelectOrBuyShip={handleSelectOrBuyShip}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectOrBuyWeapon={handleSelectOrBuyWeapon}
          onSelectOrBuySpecial={handleSelectOrBuySpecial}
          onResetProgress={handleResetProgress}
          onClose={handleCloseHangar}
          onPlayNow={handleStart}
        />
      )}

      {(gameState === 'playing' || gameState === 'paused' || gameState === 'cardSelect') && (
        <HudOverlay
          hud={hud}
          muted={save.muted}
          onTriggerSpecial={() => engineRef.current?.triggerSpecial()}
          onPause={() => handleStateRequest(gameState === 'paused' ? 'playing' : 'paused')}
          onToggleMute={handleToggleMute}
        />
      )}

      {gameState === 'cardSelect' && cardChoices.length > 0 && (
        <RoguelikeCardModal
          waveCleared={hud.wave}
          contextSubtitle={hud.cardOfferContext}
          choices={cardChoices}
          onSelectCard={handleSelectCard}
        />
      )}

      {gameState === 'paused' && (
        <PauseModal
          gameMode={hud.gameMode}
          wave={hud.wave}
          bossRushStage={hud.bossRushStage}
          bossRushTotal={hud.bossRushTotal}
          elapsedMs={hud.elapsedMs}
          score={hud.score}
          runXp={hud.runXp}
          onResume={() => handleStateRequest('playing')}
          onRestart={handleStart}
          onReturnTitle={handleReturnTitleFromPause}
        />
      )}

      {gameState === 'gameover' && runSummary && (
        <GameOverModal
          summary={runSummary}
          onPlayAgain={handleStart}
          onOpenHangar={handleOpenHangar}
          onReturnTitle={() => {
            soundEngine.playUiClick(false);
            engineRef.current?.setState('title');
            setGameState('title');
          }}
        />
      )}
    </main>
  );
}
