/* Unit tests for LW.SaveSystem */
'use strict';

module.exports = function registerSaveSystemTests(test, LW, assert) {
  const { SaveSystem } = LW;

  function resetStorage() {
    globalThis.localStorage.clear();
  }

  test('SaveSystem loads clean defaults when localStorage is empty', () => {
    resetStorage();
    const save = new SaveSystem('test_empty_key');
    assert.equal(save.data.unlockedLevel, 1);
    assert.deepEqual(save.data.completedLevels, []);
    assert.deepEqual(save.data.settings, {
      soundEnabled: true,
      musicEnabled: true,
      effectsEnabled: true,
      screenShakeEnabled: true
    });
  });

  test('SaveSystem recovers gracefully from corrupted JSON in localStorage', () => {
    resetStorage();
    globalThis.localStorage.setItem('test_bad_json', '{not valid json');
    const save = new SaveSystem('test_bad_json');
    assert.equal(save.data.unlockedLevel, 1);
    assert.deepEqual(save.data.completedLevels, []);
  });

  test('SaveSystem sanitizes invalid unlockedLevel, out-of-range completedLevels, and bad scores/settings', () => {
    resetStorage();
    globalThis.localStorage.setItem('test_dirty', JSON.stringify({
      unlockedLevel: 99,
      completedLevels: [1, 1, 9, -2, 'bad', 3],
      bestScores: { 1: 1200, 2: -50, 3: 'NaN' },
      bestTimes: { 1: 42.5, 2: 'oops' },
      settings: { soundEnabled: false, musicEnabled: 'yes' }
    }));

    const save = new SaveSystem('test_dirty');
    assert.equal(save.data.unlockedLevel, 5);
    assert.deepEqual(save.data.completedLevels, [1, 3]);
    assert.deepEqual(save.data.bestScores, { 1: 1200 });
    assert.deepEqual(save.data.bestTimes, { 1: 42.5 });
    assert.equal(save.data.settings.soundEnabled, false);
    assert.equal(save.data.settings.musicEnabled, true);
  });

  test('SaveSystem recordLevelCompletion tracks best score/time and resetProgress preserves settings', () => {
    resetStorage();
    const save = new SaveSystem('test_progress');
    save.data.settings.soundEnabled = false;
    save.recordLevelCompletion(1, 1000, 58.34, 5);
    save.recordLevelCompletion(1, 800, 62.0, 5);
    save.recordLevelCompletion(1, 1250, 44.12, 5);

    assert.equal(save.data.unlockedLevel, 2);
    assert.deepEqual(save.data.completedLevels, [1]);
    assert.equal(save.data.bestScores['1'], 1250);
    assert.equal(save.data.bestTimes['1'], 44.1);
    assert.equal(save.getTotalBestScore(), 1250);
    assert.equal(save.getBestTotalTime(), 44.1);

    save.resetProgress();
    assert.equal(save.data.unlockedLevel, 1);
    assert.deepEqual(save.data.completedLevels, []);
    assert.deepEqual(save.data.bestScores, {});
    assert.equal(save.data.settings.soundEnabled, false);
  });
};
