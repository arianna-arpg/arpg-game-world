// ---------------------------------------------------------------------------
// CO-OP LOBBY TYPES — shared handshake callback contracts for online WebRTC
// sessions orchestrated by ui/coopSetup.ts and main.ts.
// ---------------------------------------------------------------------------

export interface LobbyClass { id: string; name: string; color: string; description: string; }

export interface LobbyCallbacks {
  classes: LobbyClass[];
  /** Host a session as the chosen class. Resolves with the first invite blob, an
   *  accept(response) to complete a handshake, and newInvite() to mint a FRESH
   *  offer for the NEXT joiner (star topology — one connection per friend). */
  host: (classId: string) => Promise<{ invite: string; accept: (response: string) => Promise<void>; newInvite: () => Promise<string> }>;
  /** Join with the host's invite blob as the chosen class. Resolves with OUR
   *  response blob (paste back to host) + a `connected` promise. */
  join: (offer: string, classId: string) => Promise<{ answer: string; connected: Promise<void> }>;
  onClose: () => void;
}
