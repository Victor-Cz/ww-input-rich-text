// Commentaires : passages commentés surlignés, et plus fort celui du fil mis en avant (cf. extensions/Comments)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Schema } from 'prosemirror-model';
import { passageDecorations } from '../src/extensions/Comments.js';

const schema = new Schema({
    nodes: {
        doc: { content: 'block+' },
        paragraph: { group: 'block', content: 'inline*', attrs: { blockId: { default: null } } },
        text: { group: 'inline' },
    },
});
const doc = schema.node('doc', null, [
    schema.node('paragraph', { blockId: 'b-1' }, [schema.text('Le chat dort, le chat mange.')]),
    schema.node('paragraph', { blockId: 'b-2' }, [schema.text('Un autre bloc.')]),
]);
const text = (block, quote, occurrence = 0) => ({ kind: 'text', block, quote, occurrence });
const classes = set => set.find().map(d => [d.from, d.to, d.type.attrs.class, d.type.attrs['data-comment-thread'] ?? null]);

test('les passages des fils ouverts sont surlignés, celui du fil mis en avant plus fort', () => {
    const threads = [
        { id: 't-1', anchor: text('b-1', 'le chat', 0) },
        { id: 't-2', anchor: text('b-2', 'autre') },
        { id: 't-3', anchor: { kind: 'block', id: 'b-2', x: 0.5, y: 0.5 } },
        { id: 't-4', anchor: text('b-1', 'introuvable') },
    ];
    assert.deepEqual(classes(passageDecorations(doc, threads, null)), [
        [15, 22, 'ww-rich-comment-passage', 't-1'],
        [34, 39, 'ww-rich-comment-passage', 't-2'],
    ]);
    assert.deepEqual(classes(passageDecorations(doc, threads, { id: 't-2', anchor: threads[1].anchor })), [
        [15, 22, 'ww-rich-comment-passage', 't-1'],
        [34, 39, 'ww-rich-comment-passage -focus', 't-2'],
    ]);
});

test('un passage en train d’être commenté (brouillon, sans fil) est surligné fort', () => {
    assert.deepEqual(classes(passageDecorations(doc, [], { id: null, anchor: text('b-2', 'bloc') })), [
        [40, 44, 'ww-rich-comment-passage -focus', null],
    ]);
    // Un brouillon posé sur un bloc entier : rien à surligner ici
    assert.deepEqual(classes(passageDecorations(doc, [], { id: null, anchor: { kind: 'block', id: 'b-2' } })), []);
});

test('le nom de la cible : la citation pour un passage, sinon le type du bloc', async () => {
    const { commentLabel } = await import('../src/extensions/Comments.js');
    const typed = new Schema({
        nodes: {
            doc: { content: 'block+' },
            paragraph: { group: 'block', content: 'inline*', attrs: { blockId: { default: null } } },
            heading: { group: 'block', content: 'inline*', attrs: { blockId: { default: null }, level: { default: 2 } } },
            customImage: { group: 'block', atom: true, attrs: { blockId: { default: null } } },
            mystery: { group: 'block', atom: true, attrs: { blockId: { default: null } } },
            text: { group: 'inline' },
        },
    });
    const other = typed.node('doc', null, [
        typed.node('heading', { blockId: 'h', level: 2 }, [typed.text('Pourquoi')]),
        typed.node('paragraph', { blockId: 'p' }, [typed.text('Un paragraphe.')]),
        typed.node('customImage', { blockId: 'img' }),
        typed.node('mystery', { blockId: 'm' }),
    ]);
    assert.equal(commentLabel(doc, text('b-1', 'le chat')), 'le chat');
    assert.equal(commentLabel(doc, { kind: 'block', id: 'b-2' }), 'Paragraphe');
    assert.equal(commentLabel(other, { kind: 'block', id: 'h' }), 'Titre 2');
    assert.equal(commentLabel(other, { kind: 'block', id: 'h' }, 'en'), 'Heading 2');
    assert.equal(commentLabel(other, { kind: 'block', id: 'p' }, 'en'), 'Paragraph');
    assert.equal(commentLabel(other, { kind: 'block', id: 'img' }), 'Image');
    assert.equal(commentLabel(other, { kind: 'block', id: 'm' }), null);
    assert.equal(commentLabel(doc, { kind: 'block', id: 'absent' }), null);
    assert.equal(commentLabel(doc, { kind: 'node', id: 'b-1' }), null);
});

test('l’ancre d’un passage : bloc, texte cité sans espaces autour, rang parmi les mêmes passages', async () => {
    const { passageAnchor, sameAnchor } = await import('../src/extensions/Comments.js');
    // « le chat » apparaît deux fois (Le/le, sensible à la casse : une fois « le chat ») ; « chat » deux fois
    assert.deepEqual(passageAnchor(doc, 15, 22), text('b-1', 'le chat', 0));
    assert.deepEqual(passageAnchor(doc, 18, 22), text('b-1', 'chat', 1));
    assert.deepEqual(passageAnchor(doc, 14, 23), text('b-1', 'le chat', 0));
    assert.equal(sameAnchor(text('b-1', 'chat', 1), text('b-1', 'chat', 1)), true);
    assert.equal(sameAnchor(text('b-1', 'chat', 1), text('b-1', 'chat', 0)), false);
});

test('le passage suivi avance avec le texte, et cède la place à une nouvelle ancre reçue', async () => {
    const { trackPassages } = await import('../src/extensions/Comments.js');
    const { EditorState } = await import('prosemirror-state');
    const threads = [{ id: 't-1', anchor: text('b-1', 'le chat', 0) }];
    const start = trackPassages(doc, threads, null, null);
    assert.deepEqual([start.get('t-1').from, start.get('t-1').to], [15, 22]);

    // On retouche le passage : « le chat » devient « le chien » ; la plage suit
    const state = EditorState.create({ doc });
    const tr = state.tr.insertText('chien', 18, 22);
    const moved = trackPassages(tr.doc, threads, start, tr.mapping);
    const range = moved.get('t-1');
    assert.equal(tr.doc.textBetween(range.from, range.to), 'le chien');

    // Du texte inséré avant le passage le décale
    const before = state.tr.insertText('Oui. ', 1);
    const shifted = trackPassages(before.doc, threads, start, before.mapping);
    assert.deepEqual([shifted.get('t-1').from, shifted.get('t-1').to], [20, 27]);

    // L'ancre du fil change (enregistrée) : le passage cité est recherché
    const saved = [{ id: 't-1', anchor: text('b-1', 'le chien', 0) }];
    const after = trackPassages(tr.doc, saved, moved, null);
    assert.equal(tr.doc.textBetween(after.get('t-1').from, after.get('t-1').to), 'le chien');

    // Le passage effacé entièrement : plus de plage, le fil se replie sur son bloc
    const erased = state.tr.delete(15, 22);
    assert.equal(trackPassages(erased.doc, threads, start, erased.mapping).has('t-1'), false);
});

test('un passage sélectionné sur plusieurs blocs est cité en entier, un saut de ligne entre les blocs', async () => {
    const { passageAnchor, quoteRange, blockById } = await import('../src/extensions/Comments.js');
    // b-1 : positions 1 à 29 (texte), b-2 : 31 à 45
    const anchor = passageAnchor(doc, 15, 39);
    assert.deepEqual(anchor, text('b-1', 'le chat mange.\nUn autre', 0));
    // Le passage se retrouve à la même place, et se surligne sur les deux blocs
    assert.deepEqual(quoteRange(doc, blockById(doc, 'b-1'), anchor.quote, anchor.occurrence), { from: 15, to: 39 });
    assert.deepEqual(classes(passageDecorations(doc, [{ id: 't', anchor }], null)), [[15, 39, 'ww-rich-comment-passage', 't']]);
    // Une sélection partie de la fin d'un bloc : le passage est dans le suivant
    assert.deepEqual(passageAnchor(doc, 29, 39), text('b-2', 'Un autre', 0));
    // Un passage qui ne commence plus dans son bloc ne s'y retrouve pas
    assert.equal(quoteRange(doc, blockById(doc, 'b-1'), 'Un autre', 0), null);
});
