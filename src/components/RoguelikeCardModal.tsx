import { ROGUELIKE_CARDS } from '../game/config';
import type { RoguelikeCardId } from '../game/types';

interface RoguelikeCardModalProps {
  waveCleared: number;
  contextSubtitle?: string | null;
  choices: RoguelikeCardId[];
  onSelectCard: (cardId: RoguelikeCardId) => void;
}

export function RoguelikeCardModal({
  waveCleared,
  contextSubtitle,
  choices,
  onSelectCard,
}: RoguelikeCardModalProps) {
  const kicker =
    contextSubtitle && contextSubtitle.trim().length > 0
      ? contextSubtitle
      : `Chefe da Onda ${waveCleared} Derrotado · Melhoria Temporária`;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#040914]/92"
      role="dialog"
      aria-modal="true"
      aria-label="Escolha de Melhoria de Partida"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[#0B1528] border border-slate-700/80 shadow-[0_24px_64px_rgba(0,0,0,0.72)] overflow-hidden">
        <div className="px-5 sm:px-7 pt-5 pb-4 border-b border-slate-800/90 text-center shrink-0">
          <div className="text-[11px] font-bold tracking-widest uppercase text-amber-300">
            {kicker}
          </div>
          <h2
            className="text-2xl sm:text-3xl font-extrabold tracking-wide text-white mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            ESCOLHA UMA CARTA TÁTICA
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Válida até o fim desta missão. Selecione uma carta para continuar o avanço.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto hangar-scroll p-4 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
            {choices.map((cardId) => {
              const card = ROGUELIKE_CARDS[cardId];
              return (
                <button
                  key={cardId}
                  type="button"
                  data-card={cardId}
                  onClick={() => onSelectCard(cardId)}
                  className="group text-left p-4 sm:p-5 rounded-xl bg-[#0E1B33] hover:bg-[#142647] border border-slate-700/80 hover:border-sky-400/90 transition-colors flex flex-col justify-between gap-4 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3.5">
                      <div
                        className="w-12 h-12 rounded-xl bg-[#071020] border flex items-center justify-center shrink-0"
                        style={{ borderColor: `${card.accentColor}55` }}
                      >
                        <CardEmblemSvg cardId={cardId} color={card.accentColor} className="w-7 h-7" />
                      </div>
                      <span
                        className="text-[11px] font-bold tracking-wider uppercase"
                        style={{ color: card.accentColor }}
                      >
                        {card.tag}
                      </span>
                    </div>

                    <h3
                      className="text-lg font-extrabold text-white leading-snug group-hover:text-sky-200 transition-colors"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {card.name}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                      {card.description}
                    </p>

                    {card.tradeoff && (
                      <div className="mt-3 px-2.5 py-1.5 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs font-semibold text-rose-300">
                        Contrapartida: {card.tradeoff}
                      </div>
                    )}
                  </div>

                  <div className="w-full min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-bold text-center flex items-center justify-center transition-colors bg-[#071020] group-hover:bg-sky-500 text-sky-300 group-hover:text-slate-950 border border-slate-700/80 group-hover:border-sky-400">
                    Equipar na Missão
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function CardEmblemSvg({
  cardId,
  color,
  className = 'w-7 h-7',
}: {
  cardId: RoguelikeCardId;
  color: string;
  className?: string;
}) {
  if (cardId === 'ricochet') {
    return (
      <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
        <path
          d="M5 25 L15 7 L25 21"
          stroke={color}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M21 21 L26 22 L25 16"
          stroke={color}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="15" cy="7" r="2.8" fill="#F8FAFC" />
      </svg>
    );
  }
  if (cardId === 'orbitalDrones') {
    return (
      <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="10" stroke={color} strokeWidth="1.8" strokeDasharray="3 3" />
        <polygon points="16,10 20,19 16,17 12,19" fill="#E2E8F0" />
        <circle cx="6" cy="16" r="3" fill={color} />
        <circle cx="26" cy="16" r="3" fill={color} />
      </svg>
    );
  }
  if (cardId === 'glassCannon') {
    return (
      <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
        <polygon points="16,3 27,16 16,29 5,16" stroke={color} strokeWidth="2.3" fill={`${color}22`} />
        <path
          d="M16 8 L19 15 L14 17 L17 24"
          stroke="#F8FAFC"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (cardId === 'aggressiveRecharge') {
    return (
      <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
        <polygon points="18,3 8,17 15,17 13,29 24,14 17,14" fill={color} />
      </svg>
    );
  }
  if (cardId === 'incendiary') {
    return (
      <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
        <path
          d="M16 4 C20 10 25 13 24 20 C23 25 19.5 28 16 28 C12.5 28 9 25 8 20 C7.5 16 10 13 11 11 C11 14 13 14.5 13.5 12 C14.2 9.5 15 6.5 16 4 Z"
          fill={color}
        />
        <path
          d="M16 14 C18 17 19.5 19 19 22 C18.5 24.5 17 25.5 16 25.5 C15 25.5 13.5 24.5 13 22 C12.8 19.5 14.5 17 16 14 Z"
          fill="#FEF08A"
        />
      </svg>
    );
  }
  if (cardId === 'afterburner') {
    return (
      <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
        <path d="M6 19 L16 7 L26 19" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 26 L16 17 L23 26" stroke="#F8FAFC" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <path
        d="M16 4 L26 8.5 V16.5 C26 22.5 21.5 26.8 16 29 C10.5 26.8 6 22.5 6 16.5 V8.5 Z"
        stroke={color}
        strokeWidth="2.3"
        fill={`${color}22`}
      />
      <path
        d="M12 16.5 L15 19.5 L21 13"
        stroke="#F8FAFC"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
