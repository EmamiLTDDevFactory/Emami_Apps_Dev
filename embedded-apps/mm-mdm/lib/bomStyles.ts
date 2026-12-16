/**
 * Tailwind class strings of the BOM Master screens (and of the Material Master / Product Hierarchy landing pages, which borrow the BOM
 * landing look). Tailwind is loaded as utilities only (no reset, see app/globals.css), so the shared classes of the app (.card, .field,
 * .vh-input, .table ...) are still there: where a BOM screen has to change one of them the utility carries "!" (important), because the app's
 * own CSS is not in a cascade layer and would otherwise win.
 * Class names are written out in full on purpose: Tailwind only creates the classes it can read in the source files.
 */

/* ---------------------------------------------------------------- landing page (BOM, Material Master, Product Hierarchy watermark) */

export const BOM_LANDING = 'relative isolate overflow-hidden flex flex-col items-center justify-center gap-[28px] min-h-[calc(100vh-190px)]';

/** The Emami logo as a large, faint watermark behind the heading and tiles */
export const BOM_WATERMARK =
  'absolute left-1/2 top-[63%] w-full h-[92%] object-contain [transform:translate(-50%,-50%)] z-[-1] opacity-[0.16] pointer-events-none select-none';

export const BOM_LANDING_TITLE =
  "!relative !m-0 !pb-[14px] !text-[26px] !font-bold !tracking-[-0.02em] !text-[color:var(--ink)] !text-center after:content-[''] after:absolute after:left-1/2 after:bottom-0 after:w-[56px] after:h-[4px] after:ml-[-28px] after:rounded-[4px] after:[background:var(--grad)]";

/** The five tiles share one line (equal columns, never wider than 1120px); only a really narrow window lets them wrap */
export const BOM_TILES =
  'grid grid-cols-5 gap-[14px] w-[min(1120px,100%)] mx-auto items-stretch max-[720px]:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]';

const TILE_BASE =
  'group !flex !flex-col !items-center !justify-center !gap-[12px] !min-h-[150px] !px-[10px] !py-[16px] !text-center !leading-[1.3] !border !border-solid !rounded-[var(--radius-lg)] !text-[14px] !font-semibold !shadow-[var(--shadow-sm)] !transition-[transform,box-shadow] !duration-150 !ease-[ease] hover:![transform:translateY(-3px)] hover:!shadow-[var(--shadow-md)]';

// the tiles let the watermark show through, so the whole logo and "emami GROUP" read behind them
const TILE_COLORS = {
  green: '!text-[color:var(--ok)] !bg-[color:color-mix(in_srgb,var(--ok-soft)_74%,transparent)] !border-[#bfe8d3]',
  blue: '!text-[color:var(--accent)] !bg-[color:color-mix(in_srgb,var(--accent-soft)_74%,transparent)] !border-[color:var(--accent-line)]',
  orange: '!text-[color:var(--orange)] !bg-[color:color-mix(in_srgb,var(--orange-soft)_74%,transparent)] !border-[#fed7aa]',
  violet: '!text-[color:var(--violet)] !bg-[color:color-mix(in_srgb,var(--violet-soft)_74%,transparent)] !border-[#ddd0fb]',
} as const;
export type BomTileColor = keyof typeof TILE_COLORS;

/** A tile of the landing page; a tile that is a <button> (not a link) also resets the button look */
export const bomTile = (color: BomTileColor, asButton = false) =>
  `${TILE_BASE} ${TILE_COLORS[color]}${asButton ? ' [font-family:inherit] cursor-pointer appearance-none' : ''}`;

export const BOM_TILE_ICON =
  'grid place-items-center w-[62px] h-[62px] rounded-[18px] bg-white shadow-[0_6px_16px_-6px_rgba(15,23,42,0.25),var(--shadow-sm)] transition-[transform] duration-200 ease-[ease] group-hover:[transform:scale(1.08)_rotate(-3deg)] [&_svg]:w-[32px] [&_svg]:h-[32px]';

/** The Back button (a small pill) at the top of every BOM / Material Master page except the landing page */
export const BOM_BACK =
  '!inline-flex !items-center !gap-[6px] !h-[24px] !pl-[8px] !pr-[10px] !rounded-[999px] !text-[12px] !font-semibold !text-[color:var(--accent)] !bg-[var(--accent-soft)] !border !border-solid !border-[color:var(--accent-line)] !transition-[background,color,transform] !duration-150 !ease-[ease] hover:!bg-[var(--accent)] hover:!border-[color:var(--accent)] hover:!text-white [&_svg]:!transition-[transform] [&_svg]:!duration-150 [&_svg]:!ease-[ease] hover:[&_svg]:![transform:translateX(-2px)]';

/* ---------------------------------------------------------------- BOM screens (layout) */

/**
 * The BOM page shell: a tighter top and sides, and the compact sizes of the shared app classes (cards, section heads, tables, value-help boxes,
 * labels, alerts) that apply to everything inside it - the value-help pop-ups included.
 */
export const BOM_SCREEN = [
  '!pt-[8px] !px-[14px] !pb-[16px] !max-w-none',
  '[&_.card]:!mb-[10px]',
  '[&_.nr-card]:!p-[12px_16px]',
  '[&_.section-head]:!mb-[8px] [&_.section-head]:!gap-[10px]',
  '[&_.section-num]:!w-[24px] [&_.section-num]:!h-[24px] [&_.section-num]:!text-[12px]',
  '[&_.section-head_h3]:!text-[15px]',
  '[&_.card-bar]:!p-[8px_14px]',
  '[&_.table_th]:!px-[12px] [&_.table_th]:!py-[7px] [&_.table_td]:!px-[12px] [&_.table_td]:!py-[6px]',
  '[&_.alert]:!mt-[6px] [&_.alert]:!mx-0 [&_.alert]:!mb-0 [&_.alert]:!px-[12px] [&_.alert]:!py-[8px]',
  '[&_.vh-input]:!h-[34px] [&_.vh-btn]:!w-[32px] [&_.vh-desc]:!h-[34px] [&_.vh-desc]:!leading-[32px] [&_.vh-desc]:!text-[13px]',
  '[&_.field-label]:!text-[11.5px]',
].join(' ');

/* ---------------------------------------------------------------- headings and boxes shared by the pages */

/** The underlined small heading above a block of fields ("Basic Data", "General", "Status/Long Text"): its margins are added by the page */
const TITLE = 'w-max !font-bold !text-[color:var(--ink-2)] !normal-case !tracking-[0] !border-b-2 !border-b-[color:var(--accent-line)]';
export const BOM_TITLE = `${TITLE} min-w-[120px] !mt-[6px] !mx-0 !mb-[10px] !pb-[6px] !text-[13px]`;
/** The same heading inside the details grid (smaller) */
export const BOM_TITLE_SM = `${TITLE} min-w-[100px] !mt-[4px] !mx-0 !mb-[8px] !pb-[4px] !text-[11.5px]`;
/** The same heading in the head line of the item dialog: no space around it */
export const BOM_TITLE_PLAIN = `${TITLE} min-w-0 !m-0 !pb-[6px] !text-[13px]`;

/** A collapsible card heading (button) */
export const BOM_FIND_TOGGLE =
  '!inline-flex !items-center !gap-[8px] !p-0 !m-0 !border-0 !border-none !bg-transparent !bg-none !text-inherit ![font:inherit] !cursor-pointer hover:!text-[color:var(--accent)] focus-visible:!outline-none focus-visible:!shadow-[var(--ring)] focus-visible:!rounded-[6px]';
export const bomChevron = (open: boolean) =>
  `inline-grid place-items-center w-[22px] h-[22px] rounded-[50%] bg-[var(--subtle)] border border-solid border-[color:var(--line)] text-[color:var(--muted)] transition-[transform] duration-200 ease-[ease]${open ? '' : ' [transform:rotate(-90deg)]'}`;
export const BOM_SUMMARY = '!flex flex-wrap gap-[6px] !mt-[8px]';
/** On the card that is folded: its heading has no space below */
export const bomCollapsed = (open: boolean) => (open ? '' : ' [&_div.section-head]:!mb-0');

/** A box the user cannot type in, with the description of the code beside it */
export const BOM_DESC_INPUT =
  '!bg-[var(--subtle)] !text-[color:var(--ink-2)] !text-[13px] text-ellipsis cursor-default focus:!shadow-none focus:!border-[color:var(--line)]';
