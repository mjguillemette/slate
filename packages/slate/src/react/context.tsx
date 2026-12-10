import React, { createContext, useContext, useEffect, useRef } from 'react';
import { ChartEngine } from '../core/engine.js';
import type { ChartSyncGroup } from '../core/sync.js';
import type { ChartConfig } from '../core/types.js';

const ChartEngineContext = createContext<ChartEngine | null>(null);

export interface ChartProviderProps extends ChartConfig {
  engine?: ChartEngine;
  syncGroup?: ChartSyncGroup | null;
  children: React.ReactNode;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

function shallowEqualRecords(
  a: Record<string, unknown>,
  b: Record<string, unknown>,
  depth = 1
): boolean {
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (let i = 0; i < ka.length; i++) {
    const k = ka[i];
    const va = a[k];
    const vb = b[k];
    if (Object.is(va, vb)) continue;
    if (depth > 0 && isPlainObject(va) && isPlainObject(vb)) {
      if (!shallowEqualRecords(va, vb, depth - 1)) return false;
      continue;
    }
    return false;
  }
  return true;
}

export function ChartProvider({
  engine: externalEngine,
  syncGroup,
  children,
  ...config
}: ChartProviderProps) {
  const internalRef = useRef<ChartEngine | null>(null);
  if (!externalEngine && !internalRef.current) {
    internalRef.current = new ChartEngine(config);
  }
  const engine = externalEngine ?? internalRef.current!;

  // Sync updated React props into the engine only when config shallow-changes
  const prevConfigRef = useRef<ChartConfig>(config);
  useEffect(() => {
    if (
      !shallowEqualRecords(
        prevConfigRef.current as Record<string, unknown>,
        config as Record<string, unknown>
      )
    ) {
      prevConfigRef.current = config;
      engine.updateConfig(config);
    }
  });

  useEffect(() => {
    if (!syncGroup) return;
    return engine.attachSyncGroup(syncGroup);
  }, [engine, syncGroup]);

  // Cleanly handle both real unmount and React 18/19 StrictMode remounts
  useEffect(() => {
    if (!externalEngine) {
      engine.revive();
    }
    return () => {
      if (!externalEngine) {
        engine.dispose();
      }
    };
  }, [engine, externalEngine]);

  return (
    <ChartEngineContext.Provider value={engine}>
      {children}
    </ChartEngineContext.Provider>
  );
}

export function useChartEngine(): ChartEngine {
  const engine = useContext(ChartEngineContext);
  if (!engine) {
    throw new Error('Slate hooks and components must be used inside a <Chart> or <ChartProvider>.');
  }
  return engine;
}
