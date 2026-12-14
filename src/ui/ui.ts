import { LEVELS } from '../levels/levels';
import { NINJA_CONFIGS, SPINJITZU_MOVES } from '../game/constants';
import type { GameManager, HudSnapshot } from '../game/gameManager';
import { getTotalStars } from '../game/storage';
import type { SpinjitzuMoveId } from '../game/types';

const THEME_LABELS: Record<string, string> = {
  monastery: 'Monastery',
  caves: 'Crystal Caves',
  swamp: 'Toxic Swamp',
  volcano: 'Volcano Rift',
  fortress: 'Dark Fortress',
  christmas: 'Christmas Special',
};

const LAUNCHER_LABELS: Record<string, string> = {
  spinner: 'Spinjitzu Spinner',
  cannon: 'Dragon Cannon',
  catapult: 'Dragon Catapult',
};

function renderStarsHtml(earned: number, large = false): string {
  const cls = large ? 'star-icon star-lg' : 'star-icon';
  return [1, 2, 3]
    .map(
      (n) =>
        `<span class="${cls} ${n <= earned ? 'filled' : 'empty'}">&#9733;</span>`
    )
    .join('');
}

export class GameUI {
  private root: HTMLElement;
  private game: GameManager;
  private lastRenderKey = '';

  constructor(root: HTMLElement, game: GameManager) {
    this.root = root;
    this.game = game;
  }

  update(snap: HudSnapshot): void {
    // Avoid thrashing DOM unnecessarily during smooth gameplay
    const key = [
      snap.phase,
      snap.level.id,
      snap.score,
      snap.activeNinja,
      snap.selectedMove,
      snap.ninjaQueue.length,
      snap.monstersRemaining,
      snap.canTriggerAbility,
      snap.abilityUsed,
      snap.muted,
      snap.musicEnabled,
      snap.trackTitle,
      snap.starsEarned,
    ].join('|');

    if (key === this.lastRenderKey) return;
    this.lastRenderKey = key;

    if (snap.phase === 'menu') {
      this.renderTitleScreen(snap);
    } else if (snap.phase === 'level-select') {
      this.renderLevelSelect(snap);
    } else {
      this.renderGameplayHud(snap);
    }
  }

  private renderTitleScreen(snap: HudSnapshot): void {
    const totalStars = getTotalStars(snap.saveData);
    const maxStars = LEVELS.length * 3;
    this.root.innerHTML = `
      <div class="overlay-screen menu-screen">
        <div class="title-card">
          <div class="title-badge">LEGO MINIFIG PHYSICS ACTION</div>
          <h1 class="game-title">
            <span class="title-ninjago">NINJAGO</span>
            <span class="title-sub">ENERGY LAUNCH</span>
          </h1>
          <p class="title-tagline">
            Launch <strong>Golden Lloyd</strong> &amp; <strong>Arin</strong> to topple the corrupted <strong>Elemental Monsters</strong> across 10 handcrafted realms!
          </p>

          <div class="hero-versus-row">
            <div class="versus-group heroes">
              <div class="char-pill gold">
                <img src="./sprites/golden-lloyd.png" alt="Golden Lloyd" />
                <span>Golden Lloyd</span>
              </div>
              <div class="char-pill orange">
                <img src="./sprites/arin.png" alt="Arin" />
                <span>Arin</span>
              </div>
            </div>
            <div class="vs-badge">VS</div>
            <div class="versus-group villains">
              <div class="char-pill villain">
                <img src="./sprites/monster-earth.png" alt="Earth Monster" />
                <span>Earth</span>
              </div>
              <div class="char-pill villain">
                <img src="./sprites/monster-mutation.png" alt="Mutation Boss" />
                <span>Mutation</span>
              </div>
              <div class="char-pill villain">
                <img src="./sprites/monster-fire.png" alt="Fire Monster" />
                <span>Fire</span>
              </div>
            </div>
          </div>

          <div class="menu-actions">
            <button class="btn btn-primary btn-xl" id="btn-play-now">PLAY LEVEL 1</button>
            <button class="btn btn-secondary btn-lg" id="btn-level-select">SELECT LEVEL (1–10)</button>
            <button class="btn btn-christmas btn-lg" id="btn-christmas">&#127876; CHRISTMAS SPECIAL</button>
          </div>

          <div class="star-counter-footer">
            &#9733; Golden Stars Collected: <strong>${totalStars} / ${maxStars}</strong>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-play-now')?.addEventListener('click', () => {
      this.game.unlockAudio();
      this.game.startLevel(1);
    });
    this.root.querySelector('#btn-level-select')?.addEventListener('click', () => {
      this.game.unlockAudio();
      this.game.openLevelSelect();
    });
    this.root.querySelector('#btn-christmas')?.addEventListener('click', () => {
      this.game.unlockAudio();
      this.game.startLevel(10);
    });
  }

  private renderLevelSelect(snap: HudSnapshot): void {
    const totalStars = getTotalStars(snap.saveData);
    const cardsHtml = LEVELS.map((lvl) => {
      const prog = snap.saveData[lvl.id];
      const stars = prog?.stars ?? 0;
      const isXmas = lvl.theme === 'christmas';
      return `
        <button class="level-card theme-${lvl.theme} ${isXmas ? 'christmas-card' : ''}" data-level-id="${lvl.id}">
          <div class="level-card-top">
            <span class="level-num">${isXmas ? '&#127876; ' : ''}LVL ${lvl.id}</span>
            <span class="realm-tag">${THEME_LABELS[lvl.theme] ?? lvl.theme}</span>
          </div>
          <div class="level-card-name">${lvl.name}</div>
          <div class="level-card-sub">${lvl.subtitle}</div>
          <div class="launcher-chip">${LAUNCHER_LABELS[lvl.launcher] ?? lvl.launcher}</div>
          <div class="level-card-stars">${renderStarsHtml(stars)}</div>
          ${prog?.highScore ? `<div class="level-card-score">Best: ${prog.highScore.toLocaleString()}</div>` : '<div class="level-card-score muted">Ready to Launch</div>'}
        </button>
      `;
    }).join('');

    this.root.innerHTML = `
      <div class="overlay-screen level-select-screen">
        <div class="level-select-panel">
          <div class="panel-header">
            <button class="btn btn-ghost" id="btn-back-menu">&larr; Title</button>
            <div class="panel-title-group">
              <h2>CHOOSE REALM &amp; LEVEL</h2>
              <span class="total-stars-pill">&#9733; ${totalStars} / ${LEVELS.length * 3} Stars</span>
            </div>
          </div>
          <div class="level-grid">${cardsHtml}</div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-back-menu')?.addEventListener('click', () => {
      this.game.openMenu();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-level-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.levelId);
        this.game.startLevel(id);
      });
    });
  }

  private renderGameplayHud(snap: HudSnapshot): void {
    const activeCfg = snap.activeNinja ? NINJA_CONFIGS[snap.activeNinja] : null;
    const activeMoveCfg = SPINJITZU_MOVES[snap.selectedMove];
    const isXmas = snap.level.theme === 'christmas';

    const movesHtml = activeCfg
      ? activeCfg.moves
          .map((mId) => {
            const m = SPINJITZU_MOVES[mId];
            const isSelected = mId === snap.selectedMove;
            return `
              <button
                class="move-chip ${isSelected ? 'selected' : ''} ${snap.canTriggerAbility ? 'armed' : ''}"
                data-move-id="${mId}"
                title="${m.desc}"
              >
                <span class="move-key">${m.keyHint}</span>
                <span class="move-label">${m.shortName}</span>
              </button>
            `;
          })
          .join('')
      : '';

    const abilityBanner = activeCfg
      ? `
        <div class="ninja-hud-cluster">
          <div class="active-ninja-pill ${snap.activeNinja} ${snap.canTriggerAbility ? 'pulse-ready' : ''}" id="btn-ability-pill">
            <img src="./sprites/${activeCfg.spriteKey}.png" alt="${activeCfg.name}" />
            <div class="ninja-pill-text">
              <div class="ninja-pill-name">${activeCfg.name}</div>
              <div class="ninja-pill-ability">
                ${
                  snap.canTriggerAbility
                    ? `TAP / SPACE: ${activeMoveCfg.name}!`
                    : snap.abilityUsed
                      ? `${activeMoveCfg.shortName} Unleashed!`
                      : `Spinjitzu Ready: ${activeMoveCfg.name}`
                }
              </div>
            </div>
          </div>
          <div class="spinjitzu-move-bar" aria-label="Spinjitzu Moves">
            ${movesHtml}
          </div>
        </div>
      `
      : '';

    let modalHtml = '';
    if (snap.phase === 'victory') {
      const hasNext = snap.level.id < LEVELS.length;
      modalHtml = `
        <div class="modal-backdrop">
          <div class="result-modal victory ${isXmas ? 'christmas-modal' : ''}">
            <div class="result-kicker">${isXmas ? '&#127876; MERRY NINJAGO CHRISTMAS! &#127876;' : 'REALM DEFENDED!'}</div>
            <h2>VICTORY!</h2>
            <div class="result-stars">${renderStarsHtml(snap.starsEarned, true)}</div>
            <div class="result-score-box">
              <div class="score-line"><span>Final Score</span><strong>${snap.score.toLocaleString()}</strong></div>
              <div class="score-line sub"><span>Unused Ninja Bonus</span><span>+${snap.unusedBonus.toLocaleString()}</span></div>
            </div>
            <div class="result-actions">
              ${hasNext ? '<button class="btn btn-primary btn-lg" id="btn-next-level">NEXT LEVEL &rarr;</button>' : '<button class="btn btn-primary btn-lg" id="btn-next-level">PLAY AGAIN FROM LVL 1</button>'}
              <button class="btn btn-secondary" id="btn-replay">REPLAY</button>
              <button class="btn btn-ghost" id="btn-levels">LEVELS</button>
            </div>
          </div>
        </div>
      `;
    } else if (snap.phase === 'defeat') {
      modalHtml = `
        <div class="modal-backdrop">
          <div class="result-modal defeat">
            <div class="result-kicker">THE ELEMENTAL MONSTERS SURVIVED</div>
            <h2>OUT OF NINJA!</h2>
            <p class="defeat-sub">${snap.monstersRemaining} monster${snap.monstersRemaining === 1 ? '' : 's'} remaining. Trigger your Spinjitzu powers mid-air for massive damage!</p>
            <div class="result-actions">
              <button class="btn btn-primary btn-lg" id="btn-replay">TRY AGAIN</button>
              <button class="btn btn-ghost" id="btn-levels">LEVELS</button>
            </div>
          </div>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-left">
          <button class="hud-btn" id="hud-levels" title="Level Select">Levels</button>
          <button class="hud-btn" id="hud-restart" title="Restart (R)">&#8635; Retry</button>
          <button class="hud-btn" id="hud-view" title="Reset Camera">View</button>
          <button class="hud-btn ${snap.musicEnabled ? 'active-toggle' : ''}" id="hud-music" title="Now Playing: ${snap.trackTitle}">&#9835; ${snap.musicEnabled ? snap.trackTitle : 'Music Off'}</button>
          <button class="hud-btn" id="hud-mute" title="Toggle Sound & Voices">${snap.muted ? 'SFX Off' : 'SFX On'}</button>
          <div class="level-pill ${isXmas ? 'xmas' : ''}">
            ${isXmas ? '&#127876; ' : ''}LVL ${snap.level.id}: ${snap.level.name} &bull; ${LAUNCHER_LABELS[snap.level.launcher]}
          </div>
        </div>

        <div class="hud-center">
          ${abilityBanner}
        </div>

        <div class="hud-right">
          <div class="stat-box">
            <span class="stat-label">MONSTERS</span>
            <span class="stat-val monsters">${snap.monstersRemaining} / ${snap.totalMonsters}</span>
          </div>
          <div class="stat-box">
            <span class="stat-label">SCORE</span>
            <span class="stat-val score">${snap.score.toLocaleString()}</span>
          </div>
        </div>
      </div>

      ${
        snap.level.tip && (snap.phase === 'aiming' || snap.phase === 'intro-pan')
          ? `<div class="hud-tip">${snap.level.tip}</div>`
          : ''
      }
      ${modalHtml}
    `;

    this.root.querySelector('#hud-levels')?.addEventListener('click', () => {
      this.game.openLevelSelect();
    });
    this.root.querySelector('#hud-restart')?.addEventListener('click', () => {
      this.game.restartLevel();
    });
    this.root.querySelector('#hud-view')?.addEventListener('click', () => {
      this.game.resetCameraView();
    });
    this.root.querySelector('#hud-music')?.addEventListener('click', () => {
      this.game.toggleMusic();
    });
    this.root.querySelector('#hud-mute')?.addEventListener('click', () => {
      this.game.toggleMute();
    });
    this.root.querySelector('#btn-ability-pill')?.addEventListener('click', () => {
      this.game.triggerAbilityFromUI();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-move-id]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const moveId = btn.dataset.moveId as SpinjitzuMoveId;
        this.game.selectSpinjitzuMove(moveId);
      });
    });
    this.root.querySelector('#btn-next-level')?.addEventListener('click', () => {
      this.game.nextLevel();
    });
    this.root.querySelector('#btn-replay')?.addEventListener('click', () => {
      this.game.restartLevel();
    });
    this.root.querySelector('#btn-levels')?.addEventListener('click', () => {
      this.game.openLevelSelect();
    });
  }
}
