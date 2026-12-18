import React from 'react';
import { PixelSakuraTree } from './SakuraArt';

/**
 * Cute 16-bit Pixel-Art Japanese Stone Lantern (Toro) with warm flickering paper light
 */
const PixelStoneLantern: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`pointer-events-none relative flex flex-col items-center ${className}`}>
    <span
      aria-hidden="true"
      className="shrine-lantern-halo pointer-events-none absolute top-2 h-8 w-8 rounded-full bg-[#F5C76B]/35 blur-[6px]"
    />
    <svg
      width="24"
      height="36"
      viewBox="0 0 12 18"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="relative z-10"
    >
      {/* Top Jewel Finial (Hoju) */}
      <rect x={5} y={0} width={2} height={2} fill="#CBD5E1" />
      {/* Roof (Kasa) */}
      <rect x={2} y={2} width={8} height={2} fill="#64748B" />
      <rect x={1} y={3} width={10} height={1} fill="#94A3B8" />
      {/* Firebox (Hibukuro) with Warm Lantern Glow */}
      <rect x={3} y={4} width={6} height={4} fill="#475569" />
      <rect x={4} y={4} width={4} height={3} fill="#FDE68A" />
      <rect x={5} y={5} width={2} height={1} fill="#FFFFFF" />
      {/* Mid Platform */}
      <rect x={3} y={8} width={6} height={1} fill="#94A3B8" />
      {/* Pillar & Base */}
      <rect x={5} y={9} width={2} height={6} fill="#64748B" />
      <rect x={4} y={15} width={4} height={2} fill="#475569" />
      <rect x={3} y={17} width={6} height={1} fill="#334155" />
    </svg>
  </div>
);

/**
 * Rich Pixelated Kyoto Torii Gate with Glowing Amulet Plaque & Fallen Blossom Moss
 */
const PixelShrineTorii: React.FC = () => (
  <svg
    viewBox="0 0 132 42"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className="pointer-events-none h-24 w-auto drop-shadow-[0_0_16px_rgba(255,138,210,0.28)] sm:h-28"
  >
    {/* Curved Top Kasagi Roof */}
    <rect x={36} y={4} width={60} height={3} fill="#FF8AD2" />
    <rect x={32} y={2} width={6} height={3} fill="#FF9AD5" />
    <rect x={94} y={2} width={6} height={3} fill="#FF9AD5" />
    <rect x={39} y={7} width={54} height={2} fill="#C82B86" />
    {/* Gold Trim Underline */}
    <rect x={41} y={9} width={50} height={1} fill="#F5C76B" />
    {/* Center Tablet (Gakuzuka) */}
    <rect x={63} y={9} width={6} height={7} fill="#9D1763" />
    <rect x={64} y={10} width={4} height={5} fill="#F5C76B" />
    {/* Secondary Beam (Nuki) */}
    <rect x={39} y={15} width={54} height={3} fill="#B8257A" />
    {/* Left & Right Pillars (Hashira) */}
    <rect x={47} y={9} width={5} height={30} fill="#B8257A" />
    <rect x={48} y={9} width={2} height={30} fill="#E052A0" />
    <rect x={80} y={9} width={5} height={30} fill="#B8257A" />
    <rect x={81} y={9} width={2} height={30} fill="#E052A0" />
    {/* Dark Stone Pillar Plinths (Kamebara) */}
    <rect x={45} y={38} width={9} height={4} fill="#334155" />
    <rect x={78} y={38} width={9} height={4} fill="#334155" />
    {/* Scattered Fallen Sakura Petals & Emerald Leaves Near Pillars */}
    <rect x={24} y={39} width={4} height={2} fill="#FF9AD5" />
    <rect x={33} y={40} width={3} height={2} fill="#34D399" />
    <rect x={58} y={40} width={4} height={2} fill="#FFD6EE" />
    <rect x={70} y={39} width={3} height={2} fill="#F3ACF0" />
    <rect x={95} y={40} width={4} height={2} fill="#FF9AD5" />
    <rect x={105} y={39} width={3} height={2} fill="#34D399" />
  </svg>
);

type CouplePalette = 'sakura-indigo' | 'lavender-gold' | 'crimson-slate' | 'mint-navy';

const COUPLE_PALETTES: Record<
  CouplePalette,
  { dress: string; dressShade: string; obi: string; haori: string; hakama: string }
> = {
  'sakura-indigo': {
    dress: '#FF9AD5',
    dressShade: '#D64C98',
    obi: '#F5C76B',
    haori: '#3B82F6',
    hakama: '#1E293B',
  },
  'lavender-gold': {
    dress: '#C4B5FD',
    dressShade: '#8B5CF6',
    obi: '#FF8AD2',
    haori: '#0F766E',
    hakama: '#334155',
  },
  'crimson-slate': {
    dress: '#FB7185',
    dressShade: '#BE123C',
    obi: '#FDE68A',
    haori: '#475569',
    hakama: '#0F172A',
  },
  'mint-navy': {
    dress: '#6EE7B7',
    dressShade: '#059669',
    obi: '#FF9AD5',
    haori: '#6366F1',
    hakama: '#1E1B4B',
  },
};

/**
 * Cute Pixelated Kimono & Haori Couple Holding Hands (Facing Direction via flipX)
 */
const PixelKimonoCouple: React.FC<{
  palette?: CouplePalette;
  flipX?: boolean;
}> = ({ palette = 'sakura-indigo', flipX = false }) => {
  const colors = COUPLE_PALETTES[palette];

  return (
    <div
      className="shrine-step-bob relative flex flex-col items-center"
      style={{ transform: flipX ? 'scaleX(-1)' : undefined }}
    >
      {/* Tiny Pixel Heart Sparkle Above Couple */}
      <svg
        width="10"
        height="8"
        viewBox="0 0 5 4"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="shrine-heart-float mb-0.5"
      >
        <rect x={0} y={0} width={2} height={2} fill="#FF8AD2" />
        <rect x={3} y={0} width={2} height={2} fill="#FF8AD2" />
        <rect x={1} y={1} width={3} height={2} fill="#FFD6EE" />
        <rect x={2} y={3} width={1} height={1} fill="#FF8AD2" />
      </svg>

      {/* 20x16 Dual-Figure Pixel Art Sprite */}
      <svg
        width="44"
        height="35"
        viewBox="0 0 20 16"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {/* === LEFT FIGURE: Woman in Traditional Kimono + Kanzashi Hairpin === */}
        <rect x={2} y={0} width={4} height={2} fill="#1E1420" />
        <rect x={1} y={1} width={1} height={2} fill="#F5C76B" />
        <rect x={2} y={2} width={4} height={3} fill="#FFE0C8" />
        <rect x={4} y={3} width={1} height={1} fill="#1E1420" />
        <rect x={2} y={5} width={4} height={4} fill={colors.dress} />
        <rect x={1} y={6} width={1} height={3} fill={colors.dressShade} />
        <rect x={6} y={6} width={2} height={2} fill={colors.dress} />
        <rect x={2} y={8} width={4} height={2} fill={colors.obi} />
        <rect x={2} y={10} width={4} height={4} fill={colors.dressShade} />
        <rect x={3} y={10} width={2} height={4} fill={colors.dress} />
        <rect x={2} y={14} width={2} height={2} fill="#FFF8F2" />
        <rect x={4} y={14} width={2} height={2} fill="#F5C76B" />

        {/* Joined Hands */}
        <rect x={8} y={8} width={3} height={1} fill="#FFE0C8" />

        {/* === RIGHT FIGURE: Partner in Traditional Haori Coat & Hakama === */}
        <rect x={13} y={0} width={4} height={2} fill="#1E1420" />
        <rect x={13} y={2} width={4} height={3} fill="#FFE0C8" />
        <rect x={15} y={3} width={1} height={1} fill="#1E1420" />
        <rect x={12} y={5} width={6} height={5} fill={colors.haori} />
        <rect x={14} y={5} width={2} height={4} fill="#E2E8F0" />
        <rect x={10} y={7} width={2} height={2} fill={colors.haori} />
        <rect x={12} y={10} width={6} height={4} fill={colors.hakama} />
        <rect x={14} y={11} width={1} height={3} fill="#0F172A" />
        <rect x={12} y={14} width={2} height={2} fill="#F5C76B" />
        <rect x={16} y={14} width={2} height={2} fill="#FFF8F2" />
      </svg>
    </div>
  );
};

/**
 * Cute Pixelated Solo Shrine Visitor in Yukata Holding a Lantern or Folding Fan
 */
const PixelSoloVisitor: React.FC<{
  color?: 'mint' | 'crimson' | 'sky';
  accessory?: 'lantern' | 'fan';
  flipX?: boolean;
}> = ({ color = 'mint', accessory = 'lantern', flipX = false }) => {
  const robe =
    color === 'mint' ? '#34D399' : color === 'crimson' ? '#F472B6' : '#60A5FA';
  const robeShade =
    color === 'mint' ? '#059669' : color === 'crimson' ? '#BE185D' : '#2563EB';
  const sash =
    color === 'mint' ? '#FDE68A' : color === 'crimson' ? '#F5C76B' : '#FF9AD5';

  return (
    <div
      className="shrine-step-bob relative flex flex-col items-center"
      style={{ transform: flipX ? 'scaleX(-1)' : undefined }}
    >
      <svg
        width="26"
        height="34"
        viewBox="0 0 11 16"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x={3} y={0} width={5} height={2} fill="#1E1420" />
        <rect x={2} y={1} width={1} height={1} fill="#FF9AD5" />
        <rect x={3} y={2} width={5} height={3} fill="#FFE0C8" />
        <rect x={6} y={3} width={1} height={1} fill="#1E1420" />
        <rect x={2} y={5} width={7} height={4} fill={robe} />
        <rect x={4} y={5} width={2} height={2} fill="#FFF8F2" />
        <rect x={3} y={8} width={5} height={2} fill={sash} />
        <rect x={3} y={10} width={5} height={4} fill={robeShade} />
        <rect x={4} y={10} width={3} height={4} fill={robe} />

        {accessory === 'lantern' ? (
          <>
            <rect x={9} y={7} width={2} height={3} fill="#FDE68A" />
            <rect x={9} y={6} width={2} height={1} fill="#B8257A" />
          </>
        ) : (
          <>
            <rect x={8} y={5} width={3} height={2} fill="#FFD6EE" />
            <rect x={9} y={4} width={2} height={1} fill="#F5C76B" />
          </>
        )}

        <rect x={3} y={14} width={2} height={2} fill="#FFF8F2" />
        <rect x={6} y={14} width={2} height={2} fill="#F5C76B" />
      </svg>
    </div>
  );
};

/**
 * Cute Shorter Pixelated Child in Festival Happi/Yukata Running Playfully
 */
const PixelRunningChild: React.FC<{
  color?: 'amber' | 'teal' | 'coral';
  hasPinwheel?: boolean;
  flipX?: boolean;
}> = ({ color = 'amber', hasPinwheel = false, flipX = false }) => {
  const coat =
    color === 'amber' ? '#FBBF24' : color === 'teal' ? '#2DD4BF' : '#FB7185';
  const shade =
    color === 'amber' ? '#D97706' : color === 'teal' ? '#0D9488' : '#E11D48';
  const band =
    color === 'amber' ? '#FF8AD2' : color === 'teal' ? '#FDE68A' : '#60A5FA';

  return (
    <div
      className="shrine-run-bob relative flex flex-col items-center"
      style={{ transform: flipX ? 'scaleX(-1)' : undefined }}
    >
      <svg
        width="22"
        height="24"
        viewBox="0 0 12 13"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {/* Optional Tiny Spinning Pinwheel Held Out */}
        {hasPinwheel && (
          <>
            <rect x={9} y={3} width={1} height={5} fill="#E2E8F0" />
            <g className="shrine-pinwheel-spin">
              <rect x={8} y={0} width={3} height={1} fill="#FF9AD5" />
              <rect x={10} y={1} width={1} height={2} fill="#F5C76B" />
              <rect x={8} y={2} width={2} height={1} fill="#60A5FA" />
              <rect x={8} y={1} width={1} height={1} fill="#34D399" />
              <rect x={9} y={1} width={1} height={1} fill="#FFFDF8" />
            </g>
          </>
        )}

        {/* Hair & Playful Festival Headband */}
        <rect x={3} y={2} width={4} height={2} fill="#1E1420" />
        <rect x={3} y={3} width={4} height={1} fill={band} />
        {/* Happy Face */}
        <rect x={3} y={4} width={4} height={2} fill="#FFE0C8" />
        <rect x={6} y={4} width={1} height={1} fill="#1E1420" />
        {/* Running Happi / Yukata Coat & Raised Arm */}
        <rect x={2} y={6} width={5} height={4} fill={coat} />
        <rect x={1} y={6} width={1} height={2} fill={shade} />
        <rect x={7} y={5} width={2} height={2} fill={coat} />
        {/* Sash */}
        <rect x={2} y={8} width={5} height={1} fill={band} />
        {/* Playful Running Legs Split Mid-Stride */}
        <rect x={1} y={10} width={2} height={2} fill={shade} />
        <rect x={0} y={12} width={2} height={1} fill="#FFF8F2" />
        <rect x={6} y={10} width={2} height={2} fill={shade} />
        <rect x={7} y={12} width={2} height={1} fill="#F5C76B" />
      </svg>
    </div>
  );
};

/**
 * Tiny 16-bit Pixel Speech Bubble with 3 Animated Talking Dots
 */
const PixelChatBubble: React.FC<{
  alt?: boolean;
  tail?: 'left' | 'right';
  dotColor?: string;
}> = ({ alt = false, tail = 'left', dotColor = '#9D1763' }) => (
  <svg
    width="13"
    height="10"
    viewBox="0 0 11 9"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={alt ? 'shrine-chat-bubble-alt' : 'shrine-chat-bubble'}
  >
    {/* Bubble border */}
    <rect x={1} y={0} width={9} height={1} fill="#334155" />
    <rect x={0} y={1} width={1} height={5} fill="#334155" />
    <rect x={10} y={1} width={1} height={5} fill="#334155" />
    <rect x={1} y={6} width={9} height={1} fill="#334155" />
    {/* Crisp warm washi interior */}
    <rect x={1} y={1} width={9} height={5} fill="#FFFDF8" />
    {/* Three tiny pixel ellipsis dots */}
    <rect x={2} y={3} width={1} height={1} fill={dotColor} />
    <rect x={5} y={3} width={1} height={1} fill="#1E293B" />
    <rect x={8} y={3} width={1} height={1} fill={dotColor} />
    {/* Little pixel tail */}
    {tail === 'left' ? (
      <>
        <rect x={3} y={6} width={2} height={1} fill="#FFFDF8" />
        <rect x={2} y={7} width={2} height={1} fill="#334155" />
        <rect x={3} y={7} width={1} height={1} fill="#FFFDF8" />
        <rect x={2} y={8} width={1} height={1} fill="#334155" />
      </>
    ) : (
      <>
        <rect x={6} y={6} width={2} height={1} fill="#FFFDF8" />
        <rect x={7} y={7} width={2} height={1} fill="#334155" />
        <rect x={7} y={7} width={1} height={1} fill="#FFFDF8" />
        <rect x={8} y={8} width={1} height={1} fill="#334155" />
      </>
    )}
  </svg>
);

type ChatMemberStyle = {
  robe: string;
  shade: string;
  sash: string;
  look: 'left' | 'right';
  gesture?: boolean;
  hairpin?: string;
};

const PixelChatFriend: React.FC<{ style: ChatMemberStyle }> = ({ style }) => {
  const eyeX = style.look === 'right' ? 6 : 4;
  return (
    <svg
      width="23"
      height="31"
      viewBox="0 0 11 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Hair & Optional Pin */}
      <rect x={3} y={0} width={5} height={2} fill="#1E1420" />
      {style.hairpin && <rect x={2} y={1} width={1} height={1} fill={style.hairpin} />}
      {/* Face looking toward friend */}
      <rect x={3} y={2} width={5} height={3} fill="#FFE0C8" />
      <rect x={eyeX} y={3} width={1} height={1} fill="#1E1420" />
      {/* Yukata / Haori Torso */}
      <rect x={2} y={5} width={7} height={4} fill={style.robe} />
      <rect x={4} y={5} width={2} height={2} fill="#FFF8F2" />
      {/* Slight gesturing arm mid-conversation */}
      {style.gesture && style.look === 'right' && (
        <rect x={9} y={6} width={2} height={2} fill={style.robe} />
      )}
      {style.gesture && style.look === 'left' && (
        <rect x={0} y={6} width={2} height={2} fill={style.robe} />
      )}
      {/* Obi Sash */}
      <rect x={3} y={8} width={5} height={2} fill={style.sash} />
      {/* Lower Robe */}
      <rect x={3} y={10} width={5} height={4} fill={style.shade} />
      <rect x={4} y={10} width={3} height={4} fill={style.robe} />
      {/* Geta / Tabi Feet */}
      <rect x={3} y={14} width={2} height={2} fill="#FFF8F2" />
      <rect x={6} y={14} width={2} height={2} fill="#F5C76B" />
    </svg>
  );
};

const CHAT_GROUP_VARIANTS: Record<
  'pair-sakura' | 'trio-lantern' | 'pair-coral',
  ChatMemberStyle[]
> = {
  'pair-sakura': [
    { robe: '#C084FC', shade: '#7E22CE', sash: '#F5C76B', look: 'right', gesture: true, hairpin: '#FF9AD5' },
    { robe: '#2DD4BF', shade: '#0F766E', sash: '#FFD6EE', look: 'left' },
  ],
  'trio-lantern': [
    { robe: '#A78BFA', shade: '#5B21B6', sash: '#FDE68A', look: 'right', hairpin: '#FFD6EE' },
    { robe: '#60A5FA', shade: '#1D4ED8', sash: '#FF9AD5', look: 'left', gesture: true },
    { robe: '#FBBF24', shade: '#B45309', sash: '#334155', look: 'left' },
  ],
  'pair-coral': [
    { robe: '#FB7185', shade: '#BE123C', sash: '#FDE68A', look: 'right', hairpin: '#F5C76B' },
    { robe: '#6366F1', shade: '#312E81', sash: '#FF9AD5', look: 'left', gesture: true },
  ],
};

/**
 * Group of 2-3 Pixelated Friends Strolling Slowly While Chatting
 */
const PixelChatGroup: React.FC<{
  variant: 'pair-sakura' | 'trio-lantern' | 'pair-coral';
}> = ({ variant }) => {
  const members = CHAT_GROUP_VARIANTS[variant];
  const isTrio = members.length === 3;

  return (
    <div className="shrine-step-bob relative flex flex-col items-center">
      {/* Alternating Pixel Speech Bubbles Above the Chatting Group */}
      <div className="mb-0.5 flex items-end gap-2">
        <PixelChatBubble tail="left" dotColor="#9D1763" />
        <PixelChatBubble
          alt
          tail="right"
          dotColor={isTrio ? '#0F766E' : '#BE185D'}
        />
      </div>

      {/* Close Cluster of Walking Friends */}
      <div className="flex items-end -space-x-1">
        {members.map((m, idx) => (
          <PixelChatFriend key={idx} style={m} />
        ))}
      </div>
    </div>
  );
};

/**
 * Full-Width Kyoto Shrine Horizon Scene Anchored Flush to Footer Bottom
 */
export const FooterShrineScene: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative z-[2] mt-2 h-36 w-full overflow-hidden border-t border-[#2E1E38] bg-gradient-to-t from-[#1A1026] via-[#120C1C] to-transparent dark:border-[#1E2B4F] dark:from-[#0E1833] dark:via-[#081024] sm:h-40"
    >
      {/* Left Sakura Tree + Left Glowing Stone Lantern */}
      <PixelSakuraTree
        darkBg
        className="absolute bottom-[8px] left-2 z-10 h-28 w-28 opacity-95 sm:left-8 sm:h-32 sm:w-32"
      />
      <PixelStoneLantern className="absolute bottom-[8px] left-[7.5rem] z-10 hidden sm:flex md:left-[12rem]" />

      {/* Right Sakura Tree + Right Glowing Stone Lantern */}
      <PixelSakuraTree
        flipX
        darkBg
        className="absolute right-2 bottom-[8px] z-10 h-28 w-28 opacity-95 sm:right-8 sm:h-32 sm:w-32"
      />
      <PixelStoneLantern className="absolute right-[7.5rem] bottom-[8px] z-10 hidden sm:flex md:right-[12rem]" />

      {/* Center Kyoto Torii Gate + Flanking Path Lanterns */}
      <div className="absolute bottom-[8px] left-1/2 z-10 flex -translate-x-1/2 items-end gap-4 sm:gap-8">
        <PixelStoneLantern className="hidden md:flex" />
        <PixelShrineTorii />
        <PixelStoneLantern className="hidden md:flex" />
      </div>

      {/* Animated Pixelated Crowd: Relaxed Couples, Calm Solo Visitors & Playful Running Kids */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-24 overflow-hidden">
        {/* 1. Kimono & Haori Couple strolling calmly left-to-right (88s) */}
        <div
          className="shrine-walker shrine-walker-right"
          style={
            {
              '--walk-dur': '88s',
              '--walk-delay': '-22s',
              '--static-x': '24vw',
            } as React.CSSProperties
          }
        >
          <PixelKimonoCouple palette="sakura-indigo" />
        </div>

        {/* 2. Crimson & Slate Couple strolling calmly right-to-left (96s) */}
        <div
          className="shrine-walker shrine-walker-left hidden sm:block"
          style={
            {
              '--walk-dur': '96s',
              '--walk-delay': '-44s',
              '--static-x': '62vw',
            } as React.CSSProperties
          }
        >
          <PixelKimonoCouple palette="crimson-slate" flipX />
        </div>

        {/* 3. Mint & Navy Couple strolling calmly left-to-right (82s) */}
        <div
          className="shrine-walker shrine-walker-right hidden lg:block"
          style={
            {
              '--walk-dur': '82s',
              '--walk-delay': '-58s',
              '--static-x': '48vw',
            } as React.CSSProperties
          }
        >
          <PixelKimonoCouple palette="mint-navy" />
        </div>

        {/* 4. Lavender & Gold Couple swaying gently under the Right Sakura Tree (11s) */}
        <div className="shrine-walker shrine-walker-under-tree hidden sm:block">
          <PixelKimonoCouple palette="lavender-gold" flipX />
        </div>

        {/* 5. Solo Mint Yukata Visitor with paper lantern strolling left (74s) */}
        <div
          className="shrine-walker shrine-walker-left"
          style={
            {
              '--walk-dur': '74s',
              '--walk-delay': '-16s',
              '--static-x': '72vw',
            } as React.CSSProperties
          }
        >
          <PixelSoloVisitor color="mint" accessory="lantern" flipX />
        </div>

        {/* 6. Solo Sky-Blue Visitor with folding fan strolling right (80s) */}
        <div
          className="shrine-walker shrine-walker-right hidden md:block"
          style={
            {
              '--walk-dur': '80s',
              '--walk-delay': '-10s',
              '--static-x': '14vw',
            } as React.CSSProperties
          }
        >
          <PixelSoloVisitor color="sky" accessory="fan" />
        </div>

        {/* 7. Solo Rose-Plum Visitor with lantern strolling left (68s) */}
        <div
          className="shrine-walker shrine-walker-left hidden lg:block"
          style={
            {
              '--walk-dur': '68s',
              '--walk-delay': '-52s',
              '--static-x': '35vw',
            } as React.CSSProperties
          }
        >
          <PixelSoloVisitor color="crimson" accessory="lantern" flipX />
        </div>

        {/* 8. Playful Chasing Kid A (Amber happi coat) running right (36s) */}
        <div
          className="shrine-walker shrine-walker-right"
          style={
            {
              '--walk-dur': '36s',
              '--walk-delay': '-14s',
              '--static-x': '41vw',
            } as React.CSSProperties
          }
        >
          <PixelRunningChild color="amber" />
        </div>

        {/* 9. Playful Chasing Kid B (Teal w/ spinning pinwheel) right behind Kid A (36s) */}
        <div
          className="shrine-walker shrine-walker-right"
          style={
            {
              '--walk-dur': '36s',
              '--walk-delay': '-12.6s',
              '--static-x': '37vw',
            } as React.CSSProperties
          }
        >
          <PixelRunningChild color="teal" hasPinwheel />
        </div>

        {/* 10. Playful Kid C (Coral yukata) running left across the lantern path (42s) */}
        <div
          className="shrine-walker shrine-walker-left hidden sm:block"
          style={
            {
              '--walk-dur': '42s',
              '--walk-delay': '-28s',
              '--static-x': '56vw',
            } as React.CSSProperties
          }
        >
          <PixelRunningChild color="coral" flipX />
        </div>

        {/* 11. Chatting Pair A (Lavender & Teal friends) strolling very slowly right (104s) */}
        <div
          className="shrine-walker shrine-walker-right"
          style={
            {
              '--walk-dur': '104s',
              '--walk-delay': '-30s',
              '--static-x': '18vw',
            } as React.CSSProperties
          }
        >
          <PixelChatGroup variant="pair-sakura" />
        </div>

        {/* 12. Chatting Trio B (Violet, Sky & Amber friends) strolling very slowly left (112s) */}
        <div
          className="shrine-walker shrine-walker-left hidden md:block"
          style={
            {
              '--walk-dur': '112s',
              '--walk-delay': '-70s',
              '--static-x': '68vw',
            } as React.CSSProperties
          }
        >
          <PixelChatGroup variant="trio-lantern" />
        </div>

        {/* 13. Chatting Pair C (Coral & Indigo friends) strolling very slowly right (98s) */}
        <div
          className="shrine-walker shrine-walker-right hidden lg:block"
          style={
            {
              '--walk-dur': '98s',
              '--walk-delay': '-84s',
              '--static-x': '82vw',
            } as React.CSSProperties
          }
        >
          <PixelChatGroup variant="pair-coral" />
        </div>
      </div>

      {/* Flush Cobblestone Shrine Path (Ishidatami) Anchored to Very Bottom Edge */}
      <div
        className="absolute right-0 bottom-0 left-0 z-30 h-[10px] border-t border-[#4B365C] bg-[#1F172B] dark:border-[#3A5085] dark:bg-[#131F3D]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(255,154,213,0.16) 0 18px, transparent 18px 22px, rgba(245,199,107,0.14) 22px 36px, transparent 36px 40px)',
        }}
      />
    </div>
  );
};
