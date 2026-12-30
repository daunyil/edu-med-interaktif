import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INITIAL_DRAG_STATE,
  dragTestReducer,
  isPointInsideRect,
} from './dragState';

test('ketuk kartu lalu ketuk target memasang kartu dengan metode ketuk', () => {
  let state = dragTestReducer(INITIAL_DRAG_STATE, {type: 'KETUK_KARTU'});
  assert.equal(state.status, 'dipilih');

  state = dragTestReducer(state, {type: 'KETUK_TARGET'});
  assert.equal(state.status, 'terpasang');
  assert.equal(state.metode, 'ketuk');
});

test('ketuk target sebelum memilih kartu diabaikan', () => {
  const state = dragTestReducer(INITIAL_DRAG_STATE, {type: 'KETUK_TARGET'});
  assert.equal(state.status, 'siap');
});

test('seret ke dalam target memasang kartu dengan metode seret', () => {
  let state = dragTestReducer(INITIAL_DRAG_STATE, {type: 'MULAI_SERET'});
  assert.equal(state.status, 'diseret');

  state = dragTestReducer(state, {type: 'GESER_SERET', offsetX: 300, offsetY: 12});
  assert.equal(state.offsetX, 300);

  state = dragTestReducer(state, {
    type: 'LEPAS_SERET',
    kenaTarget: true,
    jarakPiksel: 300,
  });
  assert.equal(state.status, 'terpasang');
  assert.equal(state.metode, 'seret');
  assert.equal(state.offsetX, 0);
});

test('seret lepas di luar target mengembalikan kartu dan mencatat gagalSeret', () => {
  let state = dragTestReducer(INITIAL_DRAG_STATE, {type: 'MULAI_SERET'});
  state = dragTestReducer(state, {
    type: 'LEPAS_SERET',
    kenaTarget: false,
    jarakPiksel: 120,
  });
  assert.equal(state.status, 'siap');
  assert.equal(state.gagalSeret, 1);
});

test('sentuhan singkat pada pointer memilih lalu ketuk ulang membatalkan pilihan', () => {
  let state = dragTestReducer(INITIAL_DRAG_STATE, {type: 'MULAI_SERET'});
  state = dragTestReducer(state, {
    type: 'LEPAS_SERET',
    kenaTarget: false,
    jarakPiksel: 4,
  });
  assert.equal(state.status, 'dipilih');

  state = dragTestReducer(state, {type: 'MULAI_SERET'});
  state = dragTestReducer(state, {
    type: 'LEPAS_SERET',
    kenaTarget: false,
    jarakPiksel: 2,
  });
  assert.equal(state.status, 'siap');
});

test('ulang mengembalikan keadaan awal', () => {
  let state = dragTestReducer(INITIAL_DRAG_STATE, {type: 'KETUK_KARTU'});
  state = dragTestReducer(state, {type: 'KETUK_TARGET'});
  state = dragTestReducer(state, {type: 'ULANG'});
  assert.deepEqual(state, INITIAL_DRAG_STATE);
});

test('deteksi titik di dalam kotak target bekerja akurat', () => {
  const rect = {left: 100, right: 300, top: 200, bottom: 320};
  assert.equal(isPointInsideRect(150, 250, rect), true);
  assert.equal(isPointInsideRect(99, 250, rect), false);
  assert.equal(isPointInsideRect(150, 321, rect), false);
});
