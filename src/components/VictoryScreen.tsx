import { useCallback, useEffect, useRef } from 'react';
import { ArrowRight, Coins, Heart, Sparkles, Swords, Trophy } from 'lucide-react';
import { sfx } from '../audio/sound';
import { MonsterArt } from '../art/MonsterArt';
import { getMonsterDef, getTargetEnemy, ELEMENT_INFO } from '../game/rules';
import type { RunScreenProps } from './ScreenProps';
import { RunHud } from './RunHud';
import '../styles/followup-landmarks.css';

/**
 * Short pause after a battle is won or a wildkin is caught.
 * The reward draft opens only after the player continues from here.
 */
export function VictoryScreen({ run, actions, muted, onMute, onDeck, onBag, onMenu }: RunScreenProps) {
  const battle = run.battle;
  const reward = run.reward;
  const battleKey = battle ? `${battle.nodeId}:${battle.turn}:${battle.captured ? 'capture' : 'win'}` : '';
  const continuedRef = useRef(false);

  const captured = Boolean(battle?.captured);
  const isBoss = battle?.kind === 'boss';

  useEffect(() => {
    if (!battle) return;
    const timers: number[] = [];
    if (battle.captured) {
      timers.push(window.setTimeout(() => sfx.play('capture'), 100));
      timers.push(window.setTimeout(() => sfx.play('victory'), 560));
    } else {
      timers.push(window.setTimeout(() => sfx.play('victory'), 140));
    }
    return () => timers.forEach((timer) => window.clearTimeout(timer));
    // Play the win sting once per finished battle, not on every unrelated render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battleKey]);

  const handleContinue = useCallback(() => {
    if (continuedRef.current) return;
    continuedRef.current = true;
    sfx.play('click');
    actions.continueFromVictory();
  }, [actions]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.defaultPrevented) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
          return;
        }
      }
      event.preventDefault();
      handleContinue();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleContinue]);

  if (!battle) return null;

  // In a pack, show the last enemy you defeated (the current target), not the last
  // slot in the list: it may have fallen first.
  const featuredEnemy = battle.captured
    ? getTargetEnemy(battle)
    : (battle.enemies.find((enemy) => enemy.hp > 0) ?? getTargetEnemy(battle));
  const enemyDef = getMonsterDef(featuredEnemy.speciesId);
  const info = ELEMENT_INFO[enemyDef.element];
  const livingCount = run.party.filter((member) => member.hp > 0).length;
  const kicker = captured ? 'A new friend' : isBoss ? 'Crown quiet' : 'Battle won';
  const heading = captured ? 'Caught!' : isBoss ? 'Warden Down!' : 'Victory!';
  const line = captured
    ? `${enemyDef.name} settles beside you, curious and ready for the road ahead.`
    : isBoss
      ? `${enemyDef.name} lowers its ancient crown. The Verdant Spire takes a long, green breath.`
      : `${enemyDef.name} fades back into the brush. Take a breath — the spoils are yours.`;
  const continueLabel = captured ? `Welcome ${enemyDef.name} · See spoils` : 'Gather spoils';

  return (
    <div className={`sub-screen victory-screen ${captured ? 'victory-screen--capture' : ''}`}>
      <div className="sub-glow sub-glow--gold" aria-hidden="true" />
      <RunHud
        run={run}
        subtitle={captured ? 'Caught!' : 'Victory'}
        onDeck={onDeck}
        onBag={onBag}
        onMenu={onMenu}
        muted={muted}
        onMute={onMute}
      />

      <main className="sub-content victory-content">
        <section className="victory-card surface anim-pop" aria-labelledby="victory-title">
          <span className="victory-kicker">
            {isBoss ? <Trophy size={15} aria-hidden="true" /> : <Sparkles size={15} aria-hidden="true" />}
            {kicker}
          </span>
          <h1 id="victory-title" className="victory-heading">
            {heading}
          </h1>

          <div
            className="victory-portrait"
            style={{
              background: `radial-gradient(circle at 50% 42%, ${info.soft}, ${info.color}66 62%, transparent 84%)`,
            }}
            aria-hidden="true"
          >
            <MonsterArt monsterId={enemyDef.id} />
            {captured ? <span className="victory-stamp">Caught!</span> : null}
          </div>

          <div className="victory-enemy">
            <h2>{enemyDef.name}</h2>
            <span>{enemyDef.title}</span>
          </div>
          <p className="victory-line">{line}</p>

          <div className="victory-stats" aria-label="Battle summary">
            <span className="victory-stat">
              <Swords size={15} aria-hidden="true" />
              <strong>{battle.turn}</strong> {battle.turn === 1 ? 'turn' : 'turns'}
            </span>
            <span className="victory-stat">
              <Sparkles size={15} aria-hidden="true" />
              <strong>{battle.cardsPlayed}</strong> {battle.cardsPlayed === 1 ? 'card' : 'cards'} played
            </span>
            <span className="victory-stat">
              <Heart size={15} aria-hidden="true" />
              <strong>{livingCount}</strong> still standing
            </span>
            {reward && reward.gold > 0 ? (
              <span className="victory-stat victory-stat--gold">
                <Coins size={15} aria-hidden="true" />
                <strong>+{reward.gold}</strong> gold
              </span>
            ) : null}
          </div>

          <button
            type="button"
            className="btn btn-gold btn-lg victory-continue"
            onClick={handleContinue}
            autoFocus
          >
            {continueLabel}
            <ArrowRight size={20} aria-hidden="true" />
          </button>
          <p className="victory-hint">Press Enter to continue to your spoils.</p>
        </section>
      </main>
    </div>
  );
}

export default VictoryScreen;
