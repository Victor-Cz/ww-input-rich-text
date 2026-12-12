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
