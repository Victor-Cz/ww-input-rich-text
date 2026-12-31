// Largeur du menu : réglage, menu collé, ancien centerMenu (cf. utils/menuWidth)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isMenuStuck, menuWidthOf } from '../src/utils/menuWidth.js';

test('sans réglage : pleine largeur, ou centré avec l\'ancien centerMenu', () => {
    assert.equal(menuWidthOf({}, false), 'wide');
    assert.equal(menuWidthOf({ centerMenu: true }, false), 'fit');
    assert.equal(menuWidthOf({ centerMenu: true, menuWidth: 'text' }, false), 'text');
    assert.equal(menuWidthOf({ menuWidth: 'inconnu' }, false), 'wide');
});

test('collé en haut : menuWidthStuck, sinon la même largeur', () => {
    const content = { menuWidth: 'text', menuWidthStuck: 'wide' };
    assert.equal(menuWidthOf(content, false), 'text');
    assert.equal(menuWidthOf(content, true), 'wide');
    assert.equal(menuWidthOf({ menuWidth: 'text' }, true), 'text');
});

test('collé une fois l\'en-tête passé, jamais en haut de page', () => {
    assert.equal(isMenuStuck(0, 0), false);
    assert.equal(isMenuStuck(300, 400), false);
    assert.equal(isMenuStuck(399.4, 400), true);
    assert.equal(isMenuStuck(900, 400), true);
});
