import type React from 'react';

export type NeuronWaveVariant = 'widget' | 'page' | 'portrait';

export interface NeuronWaveDetail {
  x: number;
  y: number;
  variant: NeuronWaveVariant;
  accent?: string;
}

export const NEURON_WAVE_EVENT = 'pixel-neuron-wave';

export function triggerNeuronWave(options?: Partial<NeuronWaveDetail>): void {
  if (typeof window === 'undefined') return;
  const detail: NeuronWaveDetail = {
    x: options?.x ?? Math.round(window.innerWidth * 0.5),
    y: options?.y ?? Math.round(window.innerHeight * 0.35),
    variant: options?.variant ?? 'widget',
    accent: options?.accent,
  };
  window.dispatchEvent(new CustomEvent<NeuronWaveDetail>(NEURON_WAVE_EVENT, { detail }));
}

export function triggerNeuronWaveFromEvent(
  e: React.MouseEvent | MouseEvent | PointerEvent,
  variant: NeuronWaveVariant = 'widget',
  accent?: string
): void {
  if (typeof window === 'undefined') return;
  const hasCoords =
    typeof e.clientX === 'number' &&
    typeof e.clientY === 'number' &&
    (e.clientX !== 0 || e.clientY !== 0);

  triggerNeuronWave({
    x: hasCoords ? e.clientX : Math.round(window.innerWidth * 0.5),
    y: hasCoords ? e.clientY : Math.round(window.innerHeight * 0.4),
    variant,
    accent,
  });
}
