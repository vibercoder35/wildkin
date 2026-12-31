import { describe, expect, it } from 'vitest';
import {
  MUSIC_SCENE_CONFIGS,
  effectiveMusicVolume,
  music,
  selectMusicScene,
  type MusicScene,
} from '../src/audio/music';

describe('adaptive music scene selection', () => {
  it('uses the title theme on the title screen or with no run', () => {
    expect(selectMusicScene({ view: 'title', hasRun: false })).toBe('title');
    expect(selectMusicScene({ view: 'title', hasRun: true, phase: 'battle', battleKind: 'boss' })).toBe('title');
    expect(selectMusicScene({ view: 'game', hasRun: false, phase: 'battle', battleKind: 'boss' })).toBe('title');
  });

  it('uses explore for map, shop, rest, event and reward phases', () => {
    for (const phase of ['map', 'shop', 'rest', 'event', 'reward', 'landmark'] as const) {
      expect(selectMusicScene({ view: 'game', hasRun: true, phase })).toBe('explore');
    }
  });

  it('uses battle for wild fights and the boss layer for Warden fights', () => {
    expect(selectMusicScene({ view: 'game', hasRun: true, phase: 'battle', battleKind: 'wild' })).toBe('battle');
    expect(selectMusicScene({ view: 'game', hasRun: true, phase: 'battle', battleKind: 'elite' })).toBe('battle');
    expect(selectMusicScene({ view: 'game', hasRun: true, phase: 'battle', battleKind: 'boss' })).toBe('boss');
    expect(selectMusicScene({ view: 'game', hasRun: true, phase: 'battle', battleKind: 'boss' })).toBe('boss');
  });

  it('uses the calm layer for victory and finish screens', () => {
    expect(selectMusicScene({ view: 'game', hasRun: true, phase: 'victory' })).toBe('calm');
    expect(selectMusicScene({ view: 'game', hasRun: true, phase: 'won' })).toBe('calm');
    expect(selectMusicScene({ view: 'game', hasRun: true, phase: 'lost' })).toBe('calm');
  });
});

describe('music volume rules', () => {
  it('is silent when the music toggle is off or the game is muted', () => {
    expect(effectiveMusicVolume({ enabled: false, volume: 0.6, muted: false })).toBe(0);
    expect(effectiveMusicVolume({ enabled: true, volume: 0.6, muted: true })).toBe(0);
    expect(effectiveMusicVolume({ enabled: false, volume: 0.6, muted: true })).toBe(0);
  });

  it('clamps the volume between 0 and 1 and handles bad values', () => {
    expect(effectiveMusicVolume({ enabled: true, volume: 0.45, muted: false })).toBe(0.45);
    expect(effectiveMusicVolume({ enabled: true, volume: 2, muted: false })).toBe(1);
    expect(effectiveMusicVolume({ enabled: true, volume: -1, muted: false })).toBe(0);
    expect(effectiveMusicVolume({ enabled: true, volume: Number.NaN, muted: false })).toBe(0);
  });
});

describe('music scene definitions', () => {
  const scenes = Object.keys(MUSIC_SCENE_CONFIGS) as MusicScene[];

  it('defines a full pattern for every scene', () => {
    expect(scenes.sort()).toEqual(['battle', 'boss', 'calm', 'explore', 'title']);
    for (const scene of scenes) {
      const config = MUSIC_SCENE_CONFIGS[scene];
      expect(config.label.length).toBeGreaterThan(0);
      expect(config.bpm).toBeGreaterThanOrEqual(40);
      expect(config.bpm).toBeLessThanOrEqual(200);
      expect(config.chords.length).toBeGreaterThan(0);
      for (const chord of config.chords) expect(chord.length).toBeGreaterThan(0);
      expect(config.bassPattern).toHaveLength(16);
      expect(config.arpPattern).toHaveLength(16);
      expect(config.level).toBeGreaterThan(0);
      expect(config.level).toBeLessThanOrEqual(1);
      for (const gain of [config.padGain, config.arpGain, config.bassGain, config.drumGain]) {
        expect(gain).toBeGreaterThanOrEqual(0);
      }
      for (const step of [...config.kickPattern, ...config.snarePattern, ...config.hatPattern]) {
        expect(step).toBeGreaterThanOrEqual(0);
        expect(step).toBeLessThan(16);
      }
    }
  });

  it('gives each main scene its own tempo and mood', () => {
    const title = MUSIC_SCENE_CONFIGS.title;
    const explore = MUSIC_SCENE_CONFIGS.explore;
    const battle = MUSIC_SCENE_CONFIGS.battle;
    const boss = MUSIC_SCENE_CONFIGS.boss;
    expect(title.bpm).toBeLessThan(explore.bpm);
    expect(explore.bpm).toBeLessThan(battle.bpm);
    expect(battle.bpm).toBeLessThan(boss.bpm);
    expect(title.kickPattern).toHaveLength(0);
    expect(battle.kickPattern.length).toBeGreaterThan(0);
    expect(boss.kickPattern.length).toBeGreaterThan(battle.kickPattern.length);
  });
});

describe('music API safety without Web Audio', () => {
  it('does not throw when audio is unavailable', () => {
    expect(() => {
      music.setScene('explore');
      music.sync({ enabled: true, volume: 0.5, muted: false });
      music.setScene('boss');
      music.stop();
    }).not.toThrow();
    expect(music.currentScene()).toBe('boss');
    expect(music.isPlaying()).toBe(false);
  });
});
