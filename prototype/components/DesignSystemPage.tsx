import React, { useState } from 'react';
import { ConfigProvider, Button as AButton, Input as AInput, Select as ASelect, Switch as ASwitch, Checkbox as ACheckbox, Radio as ARadio, Tag as ATag, Table as ATable, Alert as AAlert, Modal as AModal, Drawer as ADrawer, Tabs as ATabs, message as amessage, notification as anotification } from 'antd';
import { ChevronLeft, ChevronRight, Heart, Package, Sparkles, MessageCircle, ExternalLink, Palette, Settings, Upload, Search, Plus, Pencil, Trash2, Download, FileText, Bell, Check, X, AlertTriangle } from 'lucide-react';

// "Design system" sub-page of /docs. Laid out like the BizX Design System file in Figma
// (https://www.figma.com/design/7zqiRCcGzBg9K2X6oYBwI6): grey title bar with breadcrumb + version chip,
// diamond section headings, colour swatch groups, typography spec cards and a button state matrix.
// Every token value below was read from that Figma file (variables prefixed --aibox-*).

const TXT = '#010819';
const SEC = '#6b707b';
const FONT_BRAND = "'IBM Plex Sans Thai', sans-serif";
const FIGMA_URL = 'https://www.figma.com/design/7zqiRCcGzBg9K2X6oYBwI6/-BizX--Design-System?m=auto&t=P6qhIG5u3I1gp4B0-1';

// ---- Figma-style building blocks -----------------------------------------------------------------

const FHeader: React.FC<{ group: string; sub: string; title: string }> = ({ group, sub, title }) => (
  <div className="rounded-xl px-6 py-5 flex items-start justify-between gap-4" style={{ background: '#eeeeee' }}>
    <div>
      <div className="flex items-center gap-2 text-[12px] font-medium">
        <span style={{ color: '#a0a3ac' }}>{group}</span>
        <span className="w-px h-3.5" style={{ background: '#a0a3ac' }} />
        <span style={{ color: TXT }}>{sub}</span>
      </div>
      <h2 className="text-[28px] font-semibold leading-tight mt-2" style={{ color: '#333' }}>{title}</h2>
    </div>
    <span className="shrink-0 rounded-md bg-white px-2.5 py-1 text-[12px]" style={{ color: TXT }}>Version: <b>v1.0</b></span>
  </div>
);

const FSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="mt-9 first:mt-0">
    <div className="flex items-center gap-2 pb-3 border-b" style={{ borderColor: '#e4e5e7' }}>
      <span className="w-2.5 h-2.5 rotate-45 shrink-0" style={{ background: '#1da1f2' }} />
      <h3 className="text-[20px] font-semibold" style={{ color: TXT }}>{title}</h3>
      <span className="rounded px-1.5 py-px text-[9px] font-medium" style={{ background: '#e6edfe', color: '#1f5df9' }}>Tag</span>
    </div>
    <div className="mt-5">{children}</div>
  </div>
);

const FGroupLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="text-[16px] font-semibold mt-7 mb-3 first:mt-0" style={{ color: TXT }}>{children}</div>
);

const Frame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <section className="rounded-2xl bg-white border border-slate-200 p-6">{children}</section>
);

// ---- colours -------------------------------------------------------------------------------------

type Sw = [string, string]; // [token label, hex or hex+alpha]
const checker = 'repeating-conic-gradient(#e4e5e7 0% 25%, #fff 0% 50%) 50% / 10px 10px';

const Swatch: React.FC<{ item: Sw }> = ({ item: [name, hex] }) => (
  <div className="w-[72px]">
    <div className="h-12 rounded-md border border-black/[0.06]" style={{ background: hex.length > 7 || hex === '#ffffff00' ? `linear-gradient(${hex},${hex}), ${checker}` : hex }} />
    <div className="mt-1 text-[10px] font-medium leading-tight break-words" style={{ color: TXT }}>{name}</div>
    <div className="text-[10px] font-mono leading-tight" style={{ color: '#a0a3ac' }}>{hex}</div>
  </div>
);

// A row of swatches. Each entry of `groups` is one cluster (e.g. default / hover / pressed) kept tight;
// clusters are spaced apart, as in the Figma frames.
const SwatchRow: React.FC<{ items?: Sw[]; groups?: Sw[][] }> = ({ items, groups }) => (
  <div className="flex flex-wrap gap-x-7 gap-y-4">
    {(groups ?? [items ?? []]).map((g, i) => (
      <div key={i} className="flex flex-wrap gap-x-1.5 gap-y-3">{g.map(it => <Swatch key={it[0] + it[1]} item={it} />)}</div>
    ))}
  </div>
);

const STATUS_NAMES = ['default', 'success-100', 'success-200', 'info-100', 'info-200', 'warning-100', 'warning-200', 'error-100', 'error-200', 'rework-100', 'rework-200', 'reject-100', 'reject-200'];
const TEXT_STATUS = ['#bfbfbf', '#00994d', '#00b359', '#0644e0', '#386ffa', '#c79305', '#f9b806', '#f04542', '#f25c5a', '#7b51e1', '#8b67e5', '#fc5836', '#fc6e51'];
const BG_STATUS = ['#bbbec4', '#e5fff2', '#00b359', '#e6edfe', '#386ffa', '#fef8e6', '#f9b806', '#fde8e7', '#f25c5a', '#eee9fb', '#8b67e5', '#ffeae6', '#fc5836'];
const zip = (names: string[], hexes: string[]): Sw[] => names.map((n, i) => [n, hexes[i]]);

// three-step cluster: prefix/default, prefix/hover, prefix/pressed
const tri = (prefix: string, d: string, h: string, p: string, steps = ['default', 'hover', 'pressed']): Sw[] => [[`${prefix}/${steps[0]}`, d], [`${prefix}/${steps[1]}`, h], [`${prefix}/${steps[2]}`, p]];

const ColorsBody: React.FC = () => (
  <>
    <SwatchRow items={[['main', '#1f5df9']]} />

    <FSection title="text">
      <SwatchRow items={[['primary', '#010819'], ['secondary', '#6b707b'], ['tertiary', '#a0a3ac'], ['placeholder', '#a0a3ac'], ['icon', '#bbbec4'], ['disable', '#adb0b8'], ['main', '#1f5df9']]} />
      <FGroupLabel>white</FGroupLabel>
      <SwatchRow items={[['primary', '#ffffff'], ['secondary', '#e4e5e7']]} />
      <FGroupLabel>status</FGroupLabel>
      <SwatchRow items={zip(STATUS_NAMES, TEXT_STATUS)} />
    </FSection>

    <FSection title="bg">
      <SwatchRow items={[['primary', '#ffffff'], ['secondary', '#f1f2f3'], ['tertiary', '#e6edfe'], ['quaternary', '#d6d7db'], ['disable', '#f1f2f3'], ['main', '#1f5df9']]} />
      <FGroupLabel>status</FGroupLabel>
      <SwatchRow items={zip(STATUS_NAMES, BG_STATUS)} />
      <FGroupLabel>opacity</FGroupLabel>
      <SwatchRow items={[['primary', '#ffffff4d'], ['secondary', '#e4e6e733'], ['tertiary', '#010819e5'], ['backdrop', '#01081999']]} />
      <FGroupLabel>action-bar</FGroupLabel>
      <SwatchRow items={[['primary', '#e6edfe']]} />
    </FSection>

    <FSection title="border">
      <SwatchRow items={[['primary', '#f1f2f3'], ['secondary', '#bbbec4'], ['disable', '#e4e5e7']]} />
    </FSection>

    <FSection title="state">
      <FGroupLabel>main</FGroupLabel>
      <SwatchRow groups={[
        tri('ma-nf-1', '#064bf9', '#064bf9', '#0644e0'), tri('ma-1', '#1f5df9', '#064bf9', '#0644e0'), tri('ma-2', '#ffffff00', '#e6edfe', '#cddbfe'),
        tri('ma-3', '#1f5df9', '#1f5df9', '#064bf9'), tri('ma-4', '#064bf9', '#064bf9', '#0644e0'), tri('ma-5', '#064bf9', '#0644e0', '#0644e0')
      ]} />
      <FGroupLabel>gray</FGroupLabel>
      <SwatchRow groups={[
        tri('g-nf-1', '#5f636d', '#777c88', '#777c88'), tri('g-1', '#5f636d', '#5f636d', '#53565f'), tri('g-2', '#ffffff00', '#f1f2f3', '#e4e5e7'),
        tri('g-3', '#a0a3ac', '#a0a3ac', '#9296a0'), tri('g-4', '#f1f2f3', '#e4e5e7', '#d6d7db'), tri('g-5', '#a0a3ac', '#6b707b', '#6b707b'), tri('g-6', '#5f636d', '#777c88', '#777c88')
      ]} />
      <FGroupLabel>white</FGroupLabel>
      <SwatchRow groups={[tri('w-nf-1', '#ffffff', '#ffffff', '#ffffff')]} />
      <FGroupLabel>status</FGroupLabel>
      <SwatchRow items={[['Default', '#e4e5e7'], ['Active', '#1f5df9'], ['Active-outer', '#1f5df933'], ['Hover', '#1f5df9'], ['Error', '#f25c5a'], ['Error-outer', '#bd120f33']]} />
    </FSection>

    <FSection title="component">
      <FGroupLabel>bg</FGroupLabel>
      <SwatchRow items={[['bg-primary', '#e4e5e7'], ['bg-raise', '#010819cc'], ['bg-hover', '#f1f2f3'], ['bg-active', '#1f5df91a'], ['bg-disable', '#f1f2f3']]} />
      <FGroupLabel>text</FGroupLabel>
      <SwatchRow items={[['text-disabled', '#bbbec4'], ['text-on-gray', '#5f636d']]} />
    </FSection>

    <FSection title="button">
      <FGroupLabel>base</FGroupLabel>
      <SwatchRow items={[['bg/disabled', '#f1f2f3'], ['text/disabled', '#bbbec4']]} />

      <FGroupLabel>contained</FGroupLabel>
      <div className="flex flex-wrap gap-x-10 gap-y-5">
        <div><div className="text-[13px] font-semibold mb-2" style={{ color: TXT }}>standard</div>
          <SwatchRow items={[['text/default', '#ffffff'], ['bg/default', '#1f5df9'], ['bg/hover', '#064bf9'], ['bg/pressed', '#0644e0']]} /></div>
        <div><div className="text-[13px] font-semibold mb-2" style={{ color: TXT }}>subsidiary</div>
          <SwatchRow items={[['text/default', '#5f636d'], ['bg/default', '#f1f2f3'], ['bg/hover', '#e4e5e7'], ['bg/pressed', '#d6d7db']]} /></div>
        <div><div className="text-[13px] font-semibold mb-2" style={{ color: TXT }}>Danger</div>
          <SwatchRow items={[['text/default', '#ffffff'], ['bg/default', '#f25c5a'], ['bg/hover', '#ee2e2b']]} /></div>
      </div>

      <FGroupLabel>outlined</FGroupLabel>
      <div className="flex flex-col gap-5">
        <div><div className="text-[13px] font-semibold mb-2" style={{ color: TXT }}>standard</div>
          <SwatchRow groups={[tri('text', '#064bf9', '#064bf9', '#0644e0'), tri('bg', '#ffffff00', '#e6edfe', '#cddbfe'), tri('border', '#1f5df9', '#1f5df9', '#064bf9')]} /></div>
        <div><div className="text-[13px] font-semibold mb-2" style={{ color: TXT }}>subsidiary</div>
          <SwatchRow groups={[tri('text', '#5f636d', '#5f636d', '#53565f'), tri('bg', '#ffffff00', '#f1f2f3', '#e4e5e7'), tri('border', '#a0a3ac', '#a0a3ac', '#9296a0')]} /></div>
        <div><div className="text-[13px] font-semibold mb-2" style={{ color: TXT }}>Danger</div>
          <SwatchRow groups={[[['text/default', '#f04542'], ['text/hover', '#ee2e2b']], [['bg/default', '#ffffff00'], ['bg/hover', '#fbd1d0']], [['border/default', '#f04542'], ['border/hover', '#ee2e2b']]]} /></div>
      </div>

      <FGroupLabel>texted</FGroupLabel>
      <div className="flex flex-col gap-5">
        <div><div className="text-[13px] font-semibold mb-2" style={{ color: TXT }}>standard</div>
          <SwatchRow groups={[tri('text', '#064bf9', '#0644e0', '#0644e0'), tri('bg', '#ffffff00', '#ffffff00', '#ffffff00')]} /></div>
        <div><div className="text-[13px] font-semibold mb-2" style={{ color: TXT }}>subsidiary</div>
          <SwatchRow groups={[tri('text', '#5f636d', '#777c88', '#777c88'), tri('bg', '#ffffff00', '#ffffff00', '#ffffff00')]} /></div>
        <div><div className="text-[13px] font-semibold mb-2" style={{ color: TXT }}>Danger</div>
          <SwatchRow groups={[[['text/default', '#f04542'], ['text/hover', '#f47471']], [['bg/default', '#ffffff00'], ['bg/hover', '#ffffff00']]]} /></div>
      </div>

      <FGroupLabel>component-icon</FGroupLabel>
      <SwatchRow items={[['default', '#a0a3ac'], ['hover', '#6b707b'], ['pressed', '#6b707b']]} />
    </FSection>
  </>
);

// ---- typography ----------------------------------------------------------------------------------

// One variant of a text style (a Figma text style such as body-lg/bold). Cards group variants that
// share one spec box, the way the Figma file does.
type Variant = { name: string; weight: 400 | 500 | 600; underline?: boolean };
type Card = { variants: Variant[]; size: number; lh: number; ls: number };
const WEIGHT_NAME: Record<number, string> = { 400: 'Regular', 500: 'Medium', 600: 'SemiBold' };
const one = (name: string, weight: 400 | 500 | 600, size: number, lh: number, ls: number): Card => ({ variants: [{ name, weight }], size, lh, ls });
const triple = (base: string, size: number, lh: number, ls: number): Card => ({
  variants: [{ name: `${base}/bold`, weight: 500 }, { name: `${base}/regular`, weight: 400 }, { name: `${base}/underline`, weight: 400, underline: true }],
  size, lh, ls
});
const pair = (name: string, size: number, lh: number, ls: number): Card => ({
  variants: [{ name, weight: 500 }, { name: `${name}-regular`, weight: 400 }], size, lh, ls
});

const DISPLAY_ROWS: { label: string; faded?: boolean; cards: Card[] }[] = [
  { label: 'header', cards: [one('h-over', 600, 32, 48, 0), one('h1', 600, 28, 44, 0), one('h2', 600, 24, 38, 0), one('subheader', 500, 20, 32, 0)] },
  { label: 'title', cards: [one('title-lg', 500, 18, 26, 0.12), one('title', 500, 16, 24, 0.18)] },
  { label: 'body', cards: [triple('body-lg', 16, 26, 0.12), triple('body', 14, 24, 0.18)] },
  { label: 'caption', cards: [triple('caption', 12, 22, 0.2), triple('remark', 10, 20, 0.24)] },
  { label: 'remark', faded: true, cards: [triple('remark', 10, 20, 0.24)] }
];
const COMPONENT_CARDS: Card[] = [pair('component/2xs', 10, 16, 0.24), pair('component/xs', 12, 16, 0.2), pair('component/sm', 14, 16, 0.12), pair('component/md', 16, 18, 0.06), pair('component/xl', 24, 38, 0)];
const BUTTON_CARDS: Card[] = [one('button/xs', 500, 12, 16, 0.2), one('button/sm', 500, 14, 16, 0.12), one('button/md', 500, 16, 24, 0.06), one('button/lg', 500, 16, 24, 0.06)];

const SAMPLE = ['ตัวอย่างข้อความภาษาไทย', 'Sample Text Typography', '0123456789'];

const TypeCard: React.FC<{ c: Card }> = ({ c }) => (
  <div className="rounded-lg bg-white p-2.5 self-start" style={{ boxShadow: '0 1px 6px rgba(0,0,0,0.1)', width: c.variants.length === 1 ? 290 : undefined, maxWidth: '100%' }}>
    <div className="flex gap-4">
      {c.variants.map(v => (
        <div key={v.name} className="min-w-0" style={{ width: c.variants.length === 1 ? '100%' : 150 }}>
          <span className="inline-block rounded px-1.5 py-px text-[10px] font-medium" style={{ background: '#e6edfe', color: '#1f5df9' }}>{WEIGHT_NAME[v.weight]}</span>
          <div className="mt-2" style={{ fontFamily: FONT_BRAND, fontWeight: v.weight, fontSize: c.size, lineHeight: `${c.lh}px`, letterSpacing: c.ls, color: TXT, textDecoration: v.underline ? 'underline' : undefined }}>
            {SAMPLE.map(t => <div key={t}>{t}</div>)}
          </div>
          {c.variants.length > 1 && (
            <div className="mt-2 text-[9px]"><div style={{ color: '#a0a3ac' }}>Name</div><div className="font-medium" style={{ color: TXT }}>{v.name}</div></div>
          )}
        </div>
      ))}
    </div>
    <div className="mt-3 rounded-md p-2 text-[9px]" style={{ background: '#f8f8f9', color: TXT }}>
      {c.variants.length === 1 && (
        <>
          <div style={{ color: '#a0a3ac' }}>Name</div>
          <div className="font-medium mb-1.5">{c.variants[0].name}</div>
        </>
      )}
      <div className="grid grid-cols-4 gap-1">
        <div><div style={{ color: '#a0a3ac' }}>Font family</div><div className="font-medium">IBM Plex Sans</div></div>
        <div><div style={{ color: '#a0a3ac' }}>Font size</div><div className="font-medium">{c.size}</div></div>
        <div><div style={{ color: '#a0a3ac' }}>Line-height</div><div className="font-medium">{c.lh}</div></div>
        <div><div style={{ color: '#a0a3ac' }}>Letter-spacing</div><div className="font-medium">{c.ls}</div></div>
      </div>
    </div>
  </div>
);

const TypographyBody: React.FC = () => (
  <>
    <FSection title="Display (breakpoint lg, md, sm)">
      <div className="flex flex-col gap-6">
        {DISPLAY_ROWS.map(r => (
          <div key={r.label} className="flex gap-4" style={{ opacity: r.faded ? 0.25 : 1 }}>
            <div className="w-14 shrink-0 pt-1 text-[12px] font-semibold" style={{ color: TXT }}>{r.label}</div>
            <div className="flex flex-wrap gap-4 min-w-0">{r.cards.map(c => <TypeCard key={c.variants[0].name} c={c} />)}</div>
          </div>
        ))}
      </div>
    </FSection>
    <FSection title="Component">
      <div className="flex flex-wrap gap-4">{COMPONENT_CARDS.map(c => <TypeCard key={c.variants[0].name} c={c} />)}</div>
    </FSection>
    <FSection title="Button">
      <div className="flex flex-wrap gap-4">{BUTTON_CARDS.map(c => <TypeCard key={c.variants[0].name} c={c} />)}</div>
    </FSection>
  </>
);

// ---- radius, spacing, effect ---------------------------------------------------------------------

const SHADOWS: { name: string; css: string }[] = [
  { name: 'raise-modal', css: '0 -1px 8px 0 rgba(0,0,0,.1), 0 4px 8px 2px rgba(0,0,0,.1)' },
  { name: 'raise-bg-none-lg', css: '0 -1px 4px 0 rgba(0,0,0,.1), 0 8px 16px 4px rgba(0,0,0,.1)' },
  { name: 'raise-bg-none-sm', css: '0 -1px 8px 0 rgba(0,0,0,.02), 0 4px 8px 2px rgba(0,0,0,.04)' },
  { name: 'section-lg', css: '0 -1px 12px 0 rgba(0,0,0,.1), 0 16px 32px 8px rgba(0,0,0,.1)' },
  { name: 'section-sm', css: '0 -1px 8px 0 rgba(0,0,0,.02), 0 4px 8px 2px rgba(0,0,0,.04)' }
];

const ShapeBody: React.FC = () => (
  <>
    <FSection title="radius">
      <div className="flex flex-wrap gap-6">
        {[['radius-2', 4, 'ปุ่ม ช่องกรอก'], ['radius-3', 8, 'การ์ด หน้าต่าง']].map(([n, r, use]) => (
          <div key={n as string}>
            <div className="w-24 h-16 border-2" style={{ borderRadius: r as number, borderColor: '#1f5df9', background: '#e6edfe' }} />
            <div className="mt-1.5 text-[12px] font-medium" style={{ color: TXT }}>{n as string} · {r as number} px</div>
            <div className="text-[11px]" style={{ color: SEC }}>{use as string}</div>
          </div>
        ))}
      </div>
    </FSection>
    <FSection title="spacing">
      <div className="flex flex-wrap items-end gap-6">
        {[['spacing-1', 4], ['spacing-2', 8], ['spacing-3', 12], ['space-10', 40]].map(([n, v]) => (
          <div key={n as string}>
            <div style={{ width: v as number, height: v as number, background: '#1f5df9', opacity: 0.85, borderRadius: 2 }} />
            <div className="mt-1.5 text-[12px] font-medium" style={{ color: TXT }}>{n as string}</div>
            <div className="text-[11px]" style={{ color: SEC }}>{v as number} px</div>
          </div>
        ))}
      </div>
    </FSection>
    <FSection title="shadow">
      <div className="flex flex-wrap gap-6 p-4 rounded-lg" style={{ background: '#f8f8f9' }}>
        {SHADOWS.map(s => (
          <div key={s.name}>
            <div className="w-36 h-20 rounded-lg bg-white" style={{ boxShadow: s.css }} />
            <div className="mt-2 text-[12px] font-medium" style={{ color: TXT }}>{s.name}</div>
          </div>
        ))}
      </div>
    </FSection>
    <FSection title="blur">
      <p className="text-[13px]" style={{ color: SEC }}>sm = background blur 10 · bg-solid = background blur 20</p>
    </FSection>
  </>
);

// ---- button ------------------------------------------------------------------------------------

type BType = 'contained' | 'contained-white' | 'outlined' | 'texted' | 'without padding';
type BVar = 'standard' | 'subsidiary' | 'danger';
type BState = 'default' | 'hovered' | 'disabled';
type BSize = 'xsmall' | 'small' | 'medium' | 'large';
// padding / font follow the Figma button/xs..lg text styles; "without padding" is shorter and has no padding or radius
const B_SIZE: Record<BSize, { h: number; hp: number; px: number; fs: number; ls: number; lh: number; r: number }> = {
  xsmall: { h: 24, hp: 24, px: 8, fs: 12, ls: 0.2, lh: 16, r: 2 }, small: { h: 32, hp: 24, px: 16, fs: 14, ls: 0.12, lh: 16, r: 4 },
  medium: { h: 40, hp: 32, px: 20, fs: 16, ls: 0.06, lh: 24, r: 4 }, large: { h: 48, hp: 40, px: 32, fs: 16, ls: 0.06, lh: 24, r: 4 }
};
type BCol = [string, string, string]; // text, bg, border
const TEXTED: Record<BVar, Record<'default' | 'hovered', string>> = {
  standard: { default: '#064bf9', hovered: '#0644e0' }, subsidiary: { default: '#5f636d', hovered: '#777c88' }, danger: { default: '#f04542', hovered: '#f47471' }
};
const B_STYLE: Record<BVar, Record<'contained' | 'outlined', Record<'default' | 'hovered', BCol>>> = {
  standard: {
    contained: { default: ['#ffffff', '#1f5df9', 'transparent'], hovered: ['#ffffff', '#0644e0', 'transparent'] },
    outlined: { default: ['#064bf9', 'transparent', '#1f5df9'], hovered: ['#0644e0', '#cddbfe', '#064bf9'] }
  },
  subsidiary: {
    contained: { default: ['#5f636d', '#f1f2f3', 'transparent'], hovered: ['#5f636d', '#d6d7db', 'transparent'] },
    outlined: { default: ['#5f636d', 'transparent', '#a0a3ac'], hovered: ['#53565f', '#e4e5e7', '#9296a0'] }
  },
  danger: {
    contained: { default: ['#ffffff', '#f25c5a', 'transparent'], hovered: ['#ffffff', '#ee2e2b', 'transparent'] },
    outlined: { default: ['#f04542', 'transparent', '#f04542'], hovered: ['#ee2e2b', '#fbd1d0', '#ee2e2b'] }
  }
};
const WHITE_TEXT: Record<BVar, Record<'default' | 'hovered', string>> = {
  standard: { default: '#1f5df9', hovered: '#0644e0' }, subsidiary: TEXTED.subsidiary, danger: TEXTED.danger
};

const FButton: React.FC<{ type: BType; variant: BVar; size: BSize; state: BState; label?: string }> = ({ type, variant, size, state, label = 'Button' }) => {
  const z = B_SIZE[size];
  const plain = type === 'without padding';
  let col: BCol;
  if (state === 'disabled') col = ['#bbbec4', plain ? 'transparent' : '#f1f2f3', 'transparent'];
  else if (type === 'contained' || type === 'outlined') col = B_STYLE[variant][type][state];
  else if (type === 'contained-white') col = [WHITE_TEXT[variant][state], '#ffffff', 'transparent'];
  else col = [TEXTED[variant][state], 'transparent', 'transparent'];
  return (
    <span
      className="inline-flex items-center justify-center whitespace-nowrap select-none"
      style={{ height: plain ? z.hp : z.h, padding: plain ? 0 : `0 ${z.px}px`, borderRadius: plain ? 0 : z.r, fontFamily: FONT_BRAND, fontWeight: 500, fontSize: z.fs, lineHeight: `${z.lh}px`, letterSpacing: z.ls, color: col[0], background: col[1], border: `1px solid ${col[2]}`, cursor: state === 'disabled' ? 'not-allowed' : 'default' }}
    >
      {label}
    </span>
  );
};

const B_TYPES: BType[] = ['contained', 'contained-white', 'outlined', 'texted', 'without padding'];
const B_VARS: BVar[] = ['standard', 'subsidiary', 'danger'];
const B_STATES: BState[] = ['default', 'hovered', 'disabled'];
const B_SIZES: BSize[] = ['xsmall', 'small', 'medium', 'large'];

// One wide matrix like the Figma frame: columns = variant × type, rows = size × state.
// One wide matrix like the Figma frame: columns = variant × type, rows = size × state.
// Every cell is placed explicitly so a full-height "rail" can sit behind the first (label) column:
// the rail and the labels are sticky, so the label column stays put while the matrix scrolls sideways,
// and the rail shows one continuous shadow down the whole table once it has been scrolled.
const LABEL_W = 84;
const ButtonMatrix: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const stick: React.CSSProperties = { position: 'sticky', left: 0, zIndex: 2 };
  const rows = 2 + B_SIZES.length * B_STATES.length;
  return (
    <div className="overflow-x-auto pb-2" onScroll={e => setScrolled(e.currentTarget.scrollLeft > 0)}>
      <div className="grid items-center gap-y-3" style={{ gridTemplateColumns: `${LABEL_W}px repeat(${B_VARS.length * B_TYPES.length}, 136px)`, width: 'max-content' }}>
        <div aria-hidden style={{ gridColumn: 1, gridRow: `1 / span ${rows}`, position: 'sticky', left: 0, zIndex: 1, alignSelf: 'stretch', background: '#fff', boxShadow: scrolled ? '8px 0 8px -6px rgba(0,0,0,0.18)' : 'none', transition: 'box-shadow .15s' }} />
        {B_VARS.map((v, vi) => (
          <div key={v} className="text-[13px] font-semibold border-b pb-1 mb-1 capitalize" style={{ gridRow: 1, gridColumn: `${2 + vi * B_TYPES.length} / span ${B_TYPES.length}`, color: TXT, borderColor: '#e4e5e7' }}>{v}</div>
        ))}
        {B_VARS.flatMap((v, vi) => B_TYPES.map((t, ti) => (
          <span key={v + t} className="text-[10px] font-medium pb-1" style={{ gridRow: 2, gridColumn: 2 + vi * B_TYPES.length + ti, color: '#a0a3ac' }}>{t}</span>
        )))}
        {B_SIZES.map((z, zi) => B_STATES.map((st, si) => {
          const row = 3 + zi * B_STATES.length + si;
          const top = si === 0 ? 14 : 0;
          return (
            <React.Fragment key={z + st}>
              <span className="text-[10px] font-medium" style={{ ...stick, gridRow: row, gridColumn: 1, color: '#a0a3ac', paddingTop: top, paddingRight: 8, alignSelf: 'stretch', display: 'flex', alignItems: 'center' }}>{si === 0 ? `${z} · ` : ''}{st}</span>
              {B_VARS.flatMap((v, vi) => B_TYPES.map((t, ti) => (
                <span key={v + t + st} style={{ gridRow: row, gridColumn: 2 + vi * B_TYPES.length + ti, marginTop: top }}><FButton type={t} variant={v} size={z} state={st} /></span>
              )))}
            </React.Fragment>
          );
        }))}
      </div>
    </div>
  );
};

const StickyCard: React.FC<{ children: React.ReactNode; shadow?: boolean }> = ({ children, shadow = true }) => (
  <div className="rounded-md bg-white p-3" style={{ boxShadow: shadow ? '0 1px 6px rgba(0,0,0,0.12)' : undefined }}>{children}</div>
);
const FlexBtn: React.FC<{ kind: 'main' | 'sub' | 'ghost' }> = ({ kind }) => (
  <span
    className="flex-1 inline-flex items-center justify-center text-[14px] font-medium"
    style={{ height: 40, borderRadius: 4, fontFamily: FONT_BRAND, background: kind === 'main' ? '#1f5df9' : kind === 'sub' ? '#f1f2f3' : 'transparent', color: kind === 'main' ? '#fff' : kind === 'sub' ? '#5f636d' : '#fff', border: kind === 'ghost' ? '1px solid #f1f2f3' : undefined }}
  >
    Button
  </span>
);
const CheckRow: React.FC<{ text: string }> = ({ text }) => (
  <div className="flex items-center gap-2 mb-2 text-[12px]" style={{ color: SEC }}>
    <span className="w-4 h-4 rounded-[3px] border" style={{ borderColor: '#bbbec4' }} />{text}
  </div>
);

const StickyBar: React.FC = () => (
  <div className="flex flex-wrap gap-5 items-start">
    <div className="w-[300px] flex flex-col gap-3">
      <StickyCard><div className="flex gap-3"><FlexBtn kind="sub" /><FlexBtn kind="main" /></div></StickyCard>
      <StickyCard><CheckRow text="title" /><div className="flex gap-3"><FlexBtn kind="sub" /><FlexBtn kind="main" /></div></StickyCard>
      <StickyCard>
        <div className="flex items-center gap-1.5 mb-2 text-[12px]" style={{ color: SEC }}><span className="w-3.5 h-3.5 rounded-full inline-flex items-center justify-center text-[9px] text-white" style={{ background: '#6b707b' }}>i</span>text here</div>
        <div className="flex gap-3 px-8"><FlexBtn kind="sub" /><FlexBtn kind="main" /></div>
      </StickyCard>
    </div>
    <div className="w-[300px] flex flex-col gap-3">
      <StickyCard shadow={false}>
        <div className="flex items-center gap-3">
          <span className="flex gap-1.5 w-24 shrink-0">{[0, 1, 2, 3].map(i => <span key={i} className="w-2 h-2 rounded-full" style={{ background: i === 0 ? '#1f5df9' : '#bbbec4' }} />)}</span>
          <FlexBtn kind="main" />
        </div>
      </StickyCard>
      <StickyCard><div className="flex"><FlexBtn kind="main" /></div></StickyCard>
      <StickyCard shadow={false}><CheckRow text="title" /><div className="flex"><FlexBtn kind="main" /></div></StickyCard>
      <div className="rounded-md p-3 flex" style={{ background: '#6b707b' }}><FlexBtn kind="ghost" /></div>
    </div>
  </div>
);

const IconCircle: React.FC<{ size: number; color: string; border: boolean; children: React.ReactNode }> = ({ size, color, border, children }) => (
  <span className="inline-flex items-center justify-center rounded-full" style={{ width: size, height: size, border: border ? `1px solid ${color}` : '1px solid transparent', color }}>{children}</span>
);

const OtherButtons: React.FC = () => (
  <div className="flex flex-wrap gap-x-12 gap-y-8">
    <div>
      <div className="text-[13px] font-semibold mb-3" style={{ color: TXT }}>Controller</div>
      <div className="flex flex-col gap-3">
        {[['default', '#53565f'], ['hover', '#6b707b']].map(([n, bg]) => (
          <div key={n} className="flex items-center gap-3">
            {[ChevronLeft, ChevronRight].map((Ic, i) => <span key={i} className="inline-flex items-center justify-center rounded-full text-white" style={{ width: 32, height: 32, background: bg }}><Ic size={16} /></span>)}
            <span className="text-[10px]" style={{ color: '#a0a3ac' }}>{n}</span>
          </div>
        ))}
      </div>
    </div>
    <div>
      <div className="text-[13px] font-semibold mb-3" style={{ color: TXT }}>Secondary icon Button</div>
      <div className="flex items-center gap-3">
        <IconCircle size={40} color="#1f5df9" border><Package size={18} /></IconCircle>
        <IconCircle size={40} color="#1f5df9" border><Heart size={18} fill="#1f5df9" /></IconCircle>
        <IconCircle size={40} color="#f25c5a" border><Package size={18} /></IconCircle>
        <IconCircle size={40} color="#f25c5a" border><Heart size={18} fill="#f25c5a" /></IconCircle>
      </div>
      <div className="flex items-center gap-3 mt-3">
        <IconCircle size={60} color="#1f5df9" border><Heart size={26} fill="#1f5df9" /></IconCircle>
        <IconCircle size={60} color="#f25c5a" border><Heart size={26} fill="#f25c5a" /></IconCircle>
        <IconCircle size={40} color="#1f5df9" border={false}><Package size={18} /></IconCircle>
        <IconCircle size={40} color="#f25c5a" border={false}><Heart size={18} fill="#f25c5a" /></IconCircle>
      </div>
    </div>
    <div>
      <div className="text-[13px] font-semibold mb-3" style={{ color: TXT }}>Floating button</div>
      <div className="flex flex-col gap-3">
        {[Sparkles, MessageCircle].map((Ic, r) => (
          <div key={r} className="flex items-center gap-3">
            {[['default', '#1f5df9'], ['hovered', '#064bf9'], ['pressed', '#0644e0'], ['disabled', '#bbbec4']].map(([n, bg]) => (
              <span key={n} className="inline-flex items-center justify-center rounded-full text-white" title={n} style={{ width: 48, height: 48, background: bg }}><Ic size={22} /></span>
            ))}
          </div>
        ))}
      </div>
      <div className="text-[10px] mt-1.5" style={{ color: '#a0a3ac' }}>default · hovered · pressed · disabled</div>
    </div>
  </div>
);

const ButtonBody: React.FC = () => (
  <>
    <FSection title="light mode"><ButtonMatrix /></FSection>
    <FSection title="Action Sticky Bar"><StickyBar /></FSection>
    <FSection title="Controller · Secondary icon Button · Floating button"><OtherButtons /></FSection>
  </>
);

const ICON_SAMPLES: { name: string; icon: React.ElementType }[] = [
  { name: 'Search', icon: Search }, { name: 'Plus', icon: Plus }, { name: 'Pencil', icon: Pencil }, { name: 'Trash2', icon: Trash2 },
  { name: 'Upload', icon: Upload }, { name: 'Download', icon: Download }, { name: 'FileText', icon: FileText }, { name: 'Settings', icon: Settings },
  { name: 'Check', icon: Check }, { name: 'X', icon: X }, { name: 'AlertTriangle', icon: AlertTriangle }, { name: 'Bell', icon: Bell }
];

const COMPONENT_MAP: { zorro: string; antd: string; use: string }[] = [
  { zorro: 'nz-button', antd: 'Button', use: 'ปุ่ม (หลัก / รอง / ขอบ / ข้อความ)' },
  { zorro: 'nz-table', antd: 'Table', use: 'ตารางรายการ แบ่งหน้า เรียงลำดับ' },
  { zorro: 'nz-modal', antd: 'Modal', use: 'หน้าต่างยืนยันและฟอร์มสั้น' },
  { zorro: 'nz-drawer', antd: 'Drawer', use: 'ลิ้นชักตั้งค่าด้านข้าง' },
  { zorro: 'nz-select / nz-input', antd: 'Select / Input', use: 'ช่องเลือกและช่องกรอก' },
  { zorro: 'nz-tag / nz-badge', antd: 'Tag / Badge', use: 'ป้ายสถานะและตัวเลข' },
  { zorro: 'nz-message / nz-notification', antd: 'message / notification', use: 'แจ้งผลชั่วคราวมุมบนขวา' }
];

const DsCard: React.FC<{ icon: React.ElementType; title: string; children: React.ReactNode }> = ({ icon: Icon, title, children }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5">
    <div className="flex items-center gap-2 text-[13px] font-bold" style={{ color: TXT }}><Icon size={15} className="text-[#1f5df9]" /> {title}</div>
    <div className="mt-3 text-[13px] font-medium leading-relaxed" style={{ color: SEC }}>{children}</div>
  </div>
);

const DsDemo: React.FC<{ title: string; hint?: string; children: React.ReactNode }> = ({ title, hint, children }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5">
    <div className="text-[13px] font-black" style={{ color: TXT }}>{title}</div>
    {hint && <div className="text-[12px] text-slate-400 font-medium mt-0.5">{hint}</div>}
    <div className="mt-4 flex flex-wrap items-center gap-3">{children}</div>
  </div>
);

const DS_TABLE_ROWS = [
  { key: '1', field: 'Invoice No.', main: 'INV-2026-0042', other: 'INV-2026-0042', result: 'MATCH' },
  { key: '2', field: 'Total Amount', main: '12,500.00', other: '12,050.00', result: 'MISMATCH' },
  { key: '3', field: 'Consignee', main: 'ABC Trading Co.', other: 'ABC Trading', result: 'PENDING_REVIEW' }
];
const RESULT_TAG: Record<string, { color: string; text: string }> = {
  MATCH: { color: 'success', text: 'ตรงกัน' },
  MISMATCH: { color: 'error', text: 'ไม่ตรงกัน' },
  PENDING_REVIEW: { color: 'warning', text: 'รอตรวจสอบ' }
};

// Real Ant Design components, themed the way the prototype does it (primary #1f5df9, 4px radius, IBM Plex Sans Thai).
const DsComponents: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [msg, msgCtx] = amessage.useMessage();
  const [noti, notiCtx] = anotification.useNotification();
  return (
    <ConfigProvider theme={DS_THEME}>
      {msgCtx}{notiCtx}
      <div className="grid md:grid-cols-2 gap-4" style={{ fontFamily: FONT_BRAND }}>
        <DsDemo title="Button" hint="ปุ่มหลัก 1 ปุ่มต่อพื้นที่ ที่เหลือใช้ปุ่มรอง">
          <AButton type="primary" icon={<Plus size={14} />}>สร้างรายการใหม่</AButton>
          <AButton>ยกเลิก</AButton>
          <AButton type="dashed" icon={<Upload size={14} />}>อัปโหลดไฟล์</AButton>
          <AButton type="text" icon={<Download size={14} />}>ดาวน์โหลด</AButton>
          <AButton danger icon={<Trash2 size={14} />}>ลบ</AButton>
          <AButton type="primary" loading>กำลังบันทึก</AButton>
          <AButton type="primary" disabled>กดไม่ได้</AButton>
        </DsDemo>

        <DsDemo title="Input / Select" hint="สูง 32 px มุมโค้ง 4 px">
          <AInput prefix={<Search size={14} className="text-slate-400" />} placeholder="ค้นหา Shipment" style={{ width: 200 }} />
          <ASelect defaultValue="inv" style={{ width: 180 }} options={[{ value: 'inv', label: 'Invoice' }, { value: 'pl', label: 'Packing List' }, { value: 'bl', label: 'Bill of Lading' }]} />
          <AInput status="error" defaultValue="CN-TH-2026" style={{ width: 200 }} />
          <AInput disabled placeholder="แก้ไม่ได้" style={{ width: 200 }} />
        </DsDemo>

        <DsDemo title="Switch / Checkbox / Radio">
          <ASwitch defaultChecked />
          <ASwitch />
          <ACheckbox defaultChecked>เริ่ม OCR ทันที</ACheckbox>
          <ACheckbox>ทับชุดเดิม</ACheckbox>
          <ARadio.Group defaultValue="a">
            <ARadio value="a">ทับชุดเดิม</ARadio>
            <ARadio value="b">รวมกับชุดเดิม</ARadio>
          </ARadio.Group>
        </DsDemo>

        <DsDemo title="Tag" hint="ป้ายสถานะ สีตามความหมาย">
          <ATag color="success">ตรงกัน</ATag>
          <ATag color="error">ไม่ตรงกัน</ATag>
          <ATag color="warning">รอตรวจสอบ</ATag>
          <ATag color="processing">กำลังอ่านไฟล์</ATag>
          <ATag>ยังไม่มีไฟล์</ATag>
          <ATag color="blue">Main</ATag>
        </DsDemo>

        <DsDemo title="Alert" hint="แถบแจ้งในหน้า">
          <div className="flex flex-col gap-2 w-full">
            <AAlert type="info" showIcon title="กำลังอ่านเอกสารอีก 2 ฉบับ ผลจะอัปเดตเองเมื่อครบ" />
            <AAlert type="warning" showIcon title="Invoice ยังไม่ถูกตรวจ — ไม่พบค่าให้เทียบ" />
            <AAlert type="error" showIcon title="Extract ไม่สำเร็จ: ไฟล์เสียหาย" />
          </div>
        </DsDemo>

        <DsDemo title="Tabs">
          <div className="w-full">
            <ATabs defaultActiveKey="1" items={[{ key: '1', label: 'ข้อมูลทั่วไป', children: <span className="text-[13px] text-slate-500">เนื้อหาแท็บแรก</span> }, { key: '2', label: 'เอกสาร', children: <span className="text-[13px] text-slate-500">เนื้อหาแท็บเอกสาร</span> }, { key: '3', label: 'ประวัติ', children: <span className="text-[13px] text-slate-500">เนื้อหาแท็บประวัติ</span> }]} />
          </div>
        </DsDemo>

        <div className="md:col-span-2">
          <DsDemo title="Table" hint="ตารางเปรียบเทียบ ตัวหนังสือชิดซ้าย ป้ายสถานะท้ายแถว">
            <div className="w-full">
              <ATable
                size="small"
                pagination={false}
                dataSource={DS_TABLE_ROWS}
                columns={[
                  { title: 'ฟิลด์', dataIndex: 'field' },
                  { title: 'เอกสารหลัก', dataIndex: 'main' },
                  { title: 'Packing List', dataIndex: 'other' },
                  { title: 'ผล', dataIndex: 'result', render: (r: string) => <ATag color={RESULT_TAG[r].color} style={{ marginInlineEnd: 0 }}>{RESULT_TAG[r].text}</ATag> }
                ]}
              />
            </div>
          </DsDemo>
        </div>

        <div className="md:col-span-2">
          <DsDemo title="Modal / Drawer / Message / Notification" hint="กดเพื่อลองของจริง">
            <AButton onClick={() => setModalOpen(true)}>เปิด Modal</AButton>
            <AButton onClick={() => setDrawerOpen(true)}>เปิด Drawer</AButton>
            <AButton onClick={() => msg.success('บันทึกเรียบร้อย')}>Message</AButton>
            <AButton onClick={() => noti.warning({ title: 'มีฟิลด์ไม่ตรง 3 รายการ', description: 'ตรวจสอบแล้วกด "ยืนยันใช้ค่านี้" หรือแก้ไขค่า', placement: 'topRight' })}>Notification</AButton>
          </DsDemo>
        </div>
      </div>

      <AModal open={modalOpen} title="ยืนยันการลบ" okText="ลบ" cancelText="ยกเลิก" okButtonProps={{ danger: true }} onOk={() => setModalOpen(false)} onCancel={() => setModalOpen(false)}>
        <p className="text-[14px]">ลบแล้วกู้คืนไม่ได้ ต้องการลบรายการนี้ใช่หรือไม่</p>
      </AModal>
      <ADrawer open={drawerOpen} title="ตั้งค่า" size={420} onClose={() => setDrawerOpen(false)} footer={<div className="flex justify-end gap-2"><AButton onClick={() => setDrawerOpen(false)}>ยกเลิก</AButton><AButton type="primary" onClick={() => setDrawerOpen(false)}>บันทึก</AButton></div>}>
        <div className="flex flex-col gap-3">
          <div><div className="text-[12px] font-bold text-slate-500 mb-1">ชื่อ</div><AInput placeholder="ชื่อรายการ" /></div>
          <div><div className="text-[12px] font-bold text-slate-500 mb-1">ประเภท</div><ASelect style={{ width: '100%' }} defaultValue="inv" options={[{ value: 'inv', label: 'Invoice' }, { value: 'pl', label: 'Packing List' }]} /></div>
        </div>
      </ADrawer>
    </ConfigProvider>
  );
};

const DS_THEME = {
  token: {
    colorPrimary: '#1f5df9', colorInfo: '#386ffa', colorSuccess: '#00b359', colorWarning: '#f9b806', colorError: '#f25c5a',
    colorText: '#010819', colorTextSecondary: '#6b707b', colorTextPlaceholder: '#a0a3ac', colorBorder: '#e4e5e7',
    borderRadius: 4, fontFamily: FONT_BRAND
  }
};

const DesignSystemPage: React.FC = () => (
  <>
    <section className="rounded-2xl bg-white border border-slate-200 p-6">
      <FHeader group="BizX" sub="Design system" title="Design system ของ BizX" />
      <p className="mt-5 text-[15px] leading-relaxed max-w-3xl" style={{ color: SEC }}>
        ชุดสไตล์ที่ต้นแบบใช้ จัดหน้าตามไฟล์ Design system บน Figma ค่าสี ตัวอักษร และปุ่มทุกค่าอ่านมาจากไฟล์นั้น และยึดตามเว็บ UAT เพื่อให้เอาไปสร้างบนเว็บจริงได้ตรงกัน
      </p>
      <a
        href={FIGMA_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-5 rounded-xl border border-slate-200 bg-white px-5 py-4 flex items-center gap-4 hover:border-[#1f5df9] hover:bg-blue-50/40 transition-colors"
      >
        <span className="w-9 h-9 rounded-lg bg-blue-50 text-[#1f5df9] flex items-center justify-center shrink-0"><Palette size={18} /></span>
        <span className="flex-1 min-w-0">
          <span className="block text-[14px] font-bold" style={{ color: TXT }}>ไฟล์ Design system บน Figma</span>
          <span className="block text-[12px] font-medium mt-0.5" style={{ color: SEC }}>ดูคอมโพเนนต์ สี และตัวอักษรต้นฉบับ</span>
        </span>
        <span className="inline-flex items-center gap-1 text-[13px] font-bold text-[#1f5df9] shrink-0">เปิดใน Figma <ExternalLink size={13} /></span>
      </a>
      <div className="grid md:grid-cols-3 gap-4 mt-5">
        <DsCard icon={Palette} title="Font">
          <div className="text-[22px] font-semibold leading-tight" style={{ fontFamily: FONT_BRAND, color: TXT }}>IBM Plex Sans Thai</div>
          <p className="mt-2">ฟอนต์เดียวทั้งระบบ น้ำหนัก Regular 400 · Medium 500 · SemiBold 600</p>
        </DsCard>
        <DsCard icon={Settings} title="คอมโพเนนต์">
          <div className="text-[22px] font-semibold leading-tight" style={{ color: TXT }}>ng-zorro · Ant Design</div>
          <p className="mt-2">เว็บ UAT ใช้ ng-zorro ต้นแบบใช้ Ant Design ตัวเดียวกัน ปรับสีและมุมโค้งตามด้านล่าง</p>
        </DsCard>
        <DsCard icon={Upload} title="ไอคอน">
          <div className="text-[22px] font-semibold leading-tight" style={{ color: TXT }}>Lucide</div>
          <p className="mt-2">ไอคอนเส้นบางชุดเดียว UAT ใช้ lucide-angular ต้นแบบใช้ lucide-react</p>
        </DsCard>
      </div>
    </section>

    <Frame>
      <FHeader group="Foundation" sub="Core system" title="Colors" />
      <div className="mt-6"><ColorsBody /></div>
    </Frame>

    <Frame>
      <FHeader group="Foundation" sub="Core system" title="Head" />
      <div className="mt-6"><TypographyBody /></div>
    </Frame>

    <Frame>
      <FHeader group="Foundation" sub="Core system" title="Radius · Spacing · Effect" />
      <div className="mt-6"><ShapeBody /></div>
    </Frame>

    <Frame>
      <FHeader group="Component" sub="Action" title="Button" />
      <div className="mt-6"><ButtonBody /></div>
    </Frame>

    <Frame>
      <FHeader group="Foundation" sub="Asset & Icon" title="Icon" />
      <div className="mt-6">
        <FSection title="Lucide">
          <p className="text-[13px] mb-4" style={{ color: SEC }}>เส้นบาง ขนาดมาตรฐาน 14–16 px สีตามข้อความรอบข้าง ไม่ใช้ไอคอนชุดอื่นปน</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {ICON_SAMPLES.map(({ name, icon: Icon }) => (
              <div key={name} className="flex flex-col items-center gap-2 rounded-lg border py-4" style={{ borderColor: '#f1f2f3' }}>
                <Icon size={20} style={{ color: TXT }} strokeWidth={2} />
                <code className="text-[11px] font-mono" style={{ color: SEC }}>{name}</code>
              </div>
            ))}
          </div>
        </FSection>
      </div>
    </Frame>

    <Frame>
      <FHeader group="Component" sub="Ant Design" title="ตัวอย่างคอมโพเนนต์" />
      <p className="mt-5 mb-5 text-[13px]" style={{ color: SEC }}>คอมโพเนนต์ Ant Design จริงที่ตั้งสีและมุมโค้งตามค่าจาก Figma กดลองได้เลย</p>
      <DsComponents />
    </Frame>

    <Frame>
      <FHeader group="Component" sub="Mapping" title="ng-zorro กับ Ant Design" />
      <p className="mt-5 mb-4 text-[13px]" style={{ color: SEC }}>ออกแบบด้วยชื่อคอมโพเนนต์ฝั่ง Ant Design ได้เลย Dev นำไปใช้ฝั่ง ng-zorro ตามตารางนี้</p>
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-400">
              <th className="px-4 py-2.5 w-[240px]">เว็บ UAT (ng-zorro)</th>
              <th className="px-4 py-2.5 w-[200px]">ต้นแบบ (Ant Design)</th>
              <th className="px-4 py-2.5">ใช้ทำอะไร</th>
            </tr>
          </thead>
          <tbody>
            {COMPONENT_MAP.map(r => (
              <tr key={r.zorro} className="border-t border-slate-100 align-top">
                <td className="px-4 py-2.5"><code className="font-mono text-[12px] font-bold text-[#1f5df9]">{r.zorro}</code></td>
                <td className="px-4 py-2.5"><code className="font-mono text-[12px] font-bold" style={{ color: TXT }}>{r.antd}</code></td>
                <td className="px-4 py-2.5 font-medium" style={{ color: SEC }}>{r.use}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Frame>
  </>
);

export default DesignSystemPage;
