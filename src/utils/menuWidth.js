/**
 * Largeur du menu (props menuWidth et menuWidthStuck) :
 * - wide : toute la largeur de l'éditeur ;
 * - text : la colonne de texte, comme l'en-tête aligné ;
 * - fit : sa propre largeur, centré sur la colonne de texte.
 */
export const MENU_WIDTHS = ['wide', 'text', 'fit'];

const DURATION = 250;

/**
 * @name menuWidthOf
 * @description Largeur en vigueur. Collé en haut, menuWidthStuck passe devant ;
 * sans menuWidth, l'ancien réglage centerMenu vaut encore « fit ».
 */
export function menuWidthOf(content, stuck) {
    if (stuck && MENU_WIDTHS.includes(content?.menuWidthStuck)) return content.menuWidthStuck;
    if (MENU_WIDTHS.includes(content?.menuWidth)) return content.menuWidth;
    return content?.centerMenu ? 'fit' : 'wide';
}

/**
 * @name isMenuStuck
 * @description Le menu est collé en haut : l'en-tête est entièrement passé (1 px
 * de tolérance, le défilement donne des positions sous le pixel).
 */
export function isMenuStuck(scrollTop, headerHeight) {
    return scrollTop > 0 && scrollTop + 1 >= headerHeight;
}

/**
 * @name measureMenu
 * @description Place du menu dans son emplacement (marges à gauche et à droite)
 * et marges latérales de son conteneur, telles qu'affichées, animation comprise.
 */
export function measureMenu(slot) {
    const menu = slot?.querySelector(':scope > .ww-rich-text__menu');
    if (!menu) return null;
    const outer = slot.getBoundingClientRect();
    const inner = menu.getBoundingClientRect();
    const box = menu.classList.contains('native-menu') ? null : menu.firstElementChild;
    const style = box ? slot.ownerDocument.defaultView.getComputedStyle(box) : null;
    return {
        box,
        slot: { paddingLeft: `${inner.left - outer.left}px`, paddingRight: `${outer.right - inner.right}px` },
        margins: style ? { marginLeft: style.marginLeft, marginRight: style.marginRight } : null,
    };
}

/**
 * @name animateMenu
 * @description Fait glisser le menu de sa place d'avant (`from`, measureMenu) à
 * celle d'après : il s'élargit ou se rétrécit au lieu de sauter. Pendant ce
 * temps il remplit son emplacement (-resizing). Rend la fonction qui l'arrête.
 */
export function animateMenu(slot, from) {
    const view = slot?.ownerDocument?.defaultView;
    const to = measureMenu(slot);
    if (!from || !to || !slot.animate || view.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;
    const same = (a, b) => Object.keys(a).every(key => Math.abs(parseFloat(a[key]) - parseFloat(b[key])) < 0.5);
    if (same(from.slot, to.slot)) return null;

    const timing = { duration: DURATION, easing: 'ease' };
    slot.classList.add('-resizing');
    const animations = [slot.animate([from.slot, to.slot], timing)];
    if (from.margins && to.margins && from.box === to.box) {
        // Les marges de la largeur « text » sont en !important, qui passe devant
        // une animation : -resizing les lève le temps du mouvement
        animations.push(to.box.animate([from.margins, to.margins], timing));
    }
    const stop = () => {
        animations.forEach(animation => animation.cancel());
        slot.classList.remove('-resizing');
    };
    animations[0].onfinish = stop;
    return stop;
}
