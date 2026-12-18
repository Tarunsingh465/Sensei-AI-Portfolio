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

/**
 * Cute Pixelated Kimono & Haori Couple Holding Hands (Facing Direction via flipX)
 */
const PixelKimonoCouple: React.FC<{
  palette?: 'sakura-indigo' | 'lavender-gold';
  flipX?: boolean;
}> = ({ palette = 'sakura-indigo', flipX = false }) => {
  const dress = palette === 'sakura-indigo' ? '#FF9AD5' : '#C4B5FD';
  const dressShade = palette === 'sakura-indigo' ? '#D64C98' : '#8B5CF6';
  const obi = palette === 'sakura-indigo' ? '#F5C76B' : '#FF8AD2';
  const haori = palette === 'sakura-indigo' ? '#3B82F6' : '#0F766E';
  const hakama = palette === 'sakura-indigo' ? '#1E293B' : '#334155';

  return (
    <div
      className="shrine-step-bob relative flex flex-col items-center"
      style={{ transform: flipX ? 'scaleX(-1)' : undefined }}
    >
      {/* Tiny Pixel Blossom / Heart Sparkle Above Couple */}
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
        {/* Hair & Kanzashi Pin */}
        <rect x={2} y={0} width={4} height={2} fill="#1E1420" />
        <rect x={1} y={1} width={1} height={2} fill="#F5C76B" />
        {/* Face */}
        <rect x={2} y={2} width={4} height={3} fill="#FFE0C8" />
        <rect x={4} y={3} width={1} height={1} fill="#1E1420" />
        {/* Kimono Collar & Sleeves */}
        <rect x={2} y={5} width={4} height={4} fill={dress} />
        <rect x={1} y={6} width={1} height={3} fill={dressShade} />
        <rect x={6} y={6} width={2} height={2} fill={dress} />
        {/* Obi Sash */}
        <rect x={2} y={8} width={4} height={2} fill={obi} />
        {/* Kimono Skirt */}
        <rect x={2} y={10} width={4} height={4} fill={dressShade} />
        <rect x={3} y={10} width={2} height={4} fill={dress} />
        {/* White Tabi Socks / Zori Sandals */}
        <rect x={2} y={14} width={2} height={2} fill="#FFF8F2" />
        <rect x={4} y={14} width={2} height={2} fill="#F5C76B" />

        {/* Joined Hands Detail Between Couple */}
        <rect x={8} y={8} width={3} height={1} fill="#FFE0C8" />

        {/* === RIGHT FIGURE: Partner in Traditional Haori Coat & Hakama === */}
        {/* Hair */}
        <rect x={13} y={0} width={4} height={2} fill="#1E1420" />
        {/* Face */}
        <rect x={13} y={2} width={4} height={3} fill="#FFE0C8" />
        <rect x={15} y={3} width={1} height={1} fill="#1E1420" />
        {/* Haori Coat */}
        <rect x={12} y={5} width={6} height={5} fill={haori} />
        <rect x={14} y={5} width={2} height={4} fill="#E2E8F0" />
        <rect x={10} y={7} width={2} height={2} fill={haori} />
        {/* Wide Hakama Trousers */}
        <rect x={12} y={10} width={6} height={4} fill={hakama} />
        <rect x={14} y={11} width={1} height={3} fill="#0F172A" />
        {/* Sandals */}
        <rect x={12} y={14} width={2} height={2} fill="#F5C76B" />
        <rect x={16} y={14} width={2} height={2} fill="#FFF8F2" />
      </svg>
    </div>
  );
};

/**
 * Cute Pixelated Solo Shrine Visitor in Yukata Holding a Lantern / Folding Fan
 */
const PixelSoloVisitor: React.FC<{
  color?: 'mint' | 'crimson' | 'sky';
  flipX?: boolean;
}> = ({ color = 'mint', flipX = false }) => {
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
        {/* Hair & Ornament */}
        <rect x={3} y={0} width={5} height={2} fill="#1E1420" />
        <rect x={2} y={1} width={1} height={1} fill="#FF9AD5" />
        {/* Face */}
        <rect x={3} y={2} width={5} height={3} fill="#FFE0C8" />
        <rect x={6} y={3} width={1} height={1} fill="#1E1420" />
        {/* Yukata Top */}
        <rect x={2} y={5} width={7} height={4} fill={robe} />
        <rect x={4} y={5} width={2} height={2} fill="#FFF8F2" />
        {/* Obi Waist Sash */}
        <rect x={3} y={8} width={5} height={2} fill={sash} />
        {/* Yukata Hem */}
        <rect x={3} y={10} width={5} height={4} fill={robeShade} />
        <rect x={4} y={10} width={3} height={4} fill={robe} />
        {/* Tiny Glowing Paper Chochin Lantern Held Out */}
        <rect x={9} y={7} width={2} height={3} fill="#FDE68A" />
        <rect x={9} y={6} width={2} height={1} fill="#B8257A" />
        {/* Sandals */}
        <rect x={3} y={14} width={2} height={2} fill="#FFF8F2" />
        <rect x={6} y={14} width={2} height={2} fill="#F5C76B" />
      </svg>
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

      {/* Animated Pixelated Kimono Couples & Solo Shrine Visitors Strolling on Path */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-24 overflow-hidden">
        {/* Kimono & Haori Couple strolling peacefully left-to-right past the Torii Gate */}
        <div
          className="shrine-walker shrine-walker-right"
          style={
            {
              '--walk-dur': '42s',
              '--walk-delay': '-11s',
            } as React.CSSProperties
          }
        >
          <PixelKimonoCouple palette="sakura-indigo" />
        </div>

        {/* Second Yukata Couple swaying softly near the Right Sakura Blossom Tree */}
        <div className="shrine-walker shrine-walker-under-tree hidden sm:block">
          <PixelKimonoCouple palette="lavender-gold" flipX />
        </div>

        {/* Solo Kimono Visitor strolling smoothly right-to-left with paper lantern */}
        <div
          className="shrine-walker shrine-walker-left"
          style={
            {
              '--walk-dur': '36s',
              '--walk-delay': '-19s',
            } as React.CSSProperties
          }
        >
          <PixelSoloVisitor color="mint" flipX />
        </div>

        {/* Second Solo Visitor strolling left-to-right across the foreground */}
        <div
          className="shrine-walker shrine-walker-right hidden md:block"
          style={
            {
              '--walk-dur': '50s',
              '--walk-delay': '-32s',
            } as React.CSSProperties
          }
        >
          <PixelSoloVisitor color="crimson" />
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
