import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';

export interface OperationsEvent {
  id: string;
  type: string;
  containerNumber?: string;
  containerId?: number;
  movementType?: string;
  slotCode?: string;
  fromSlotCode?: string;
  toSlotCode?: string;
  timestamp: string;
}

const MAX_EVENTS = 100;

interface OperationsEventContextValue {
  events: OperationsEvent[];
  lastEventAt: number | null;
  connected: boolean;
}

const OperationsEventContext = createContext<OperationsEventContextValue | null>(null);

export function OperationsEventProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const [events, setEvents] = useState<OperationsEvent[]>([]);
  const [lastEventAt, setLastEventAt] = useState<number | null>(null);
  const [connected, setConnected] = useState(false);
  const eventIdRef = useRef(0);
  const esRef = useRef<EventSource | null>(null);

  const addEvent = useCallback((payload: {
    type?: string;
    containerNumber?: string;
    containerId?: number;
    movementType?: string;
    slotCode?: string;
    fromSlotCode?: string;
    toSlotCode?: string;
    timestamp?: string;
  }) => {
    const id = `ev-${++eventIdRef.current}-${Date.now()}`;
    setEvents((prev) => {
      const next = [{ ...payload, id, timestamp: payload.timestamp ?? new Date().toISOString() } as OperationsEvent, ...prev];
      return next.slice(0, MAX_EVENTS);
    });
    setLastEventAt(Date.now());
  }, []);

  useEffect(() => {
    if (!token || !token.trim()) {
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
      setConnected(false);
      return;
    }

    const url = `/api/operations/events/stream?token=${encodeURIComponent(token)}`;
    const es = new EventSource(url);
    esRef.current = es;

    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);

    es.addEventListener('operation', (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data || '{}');
        addEvent({
          type: data.type,
          containerNumber: data.containerNumber,
          containerId: data.containerId,
          movementType: data.movementType,
          slotCode: data.slotCode,
          fromSlotCode: data.fromSlotCode,
          toSlotCode: data.toSlotCode,
          timestamp: data.timestamp,
        });
      } catch {
        // ignore parse errors
      }
    });

    return () => {
      es.close();
      esRef.current = null;
      setConnected(false);
    };
  }, [token, addEvent]);

  const value: OperationsEventContextValue = {
    events,
    lastEventAt,
    connected,
  };

  return (
    <OperationsEventContext.Provider value={value}>
      {children}
    </OperationsEventContext.Provider>
  );
}

export function useOperationsEvents(): OperationsEventContextValue {
  const ctx = useContext(OperationsEventContext);
  if (!ctx) {
    return {
      events: [],
      lastEventAt: null,
      connected: false,
    };
  }
  return ctx;
}
