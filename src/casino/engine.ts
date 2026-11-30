// Tipos de los motores de mesa (póker, parchís…). Sin React ni navegador: los usa también el servidor de Cloudflare.
export interface SeatInfo { uid: string; nick: string; dna: any; bot: boolean }

export interface Engine<S, A> {
  /** estado nuevo (mano o partida) con estos asientos */
  create(seats: SeatInfo[], prev: S | null, seed: number): S;
  /** asiento que tiene que jugar ahora, o null */
  turn(s: S): number | null;
  /** aplica una jugada válida; si no es válida devuelve el mismo estado */
  act(s: S, seat: number, a: A): S;
  /** jugada del bot (o del reloj, si un humano no responde) */
  bot(s: S, seat: number): A;
  /** pasos automáticos (repartir la siguiente calle, sacar bola...) y cuánto esperar */
  auto?(s: S): { wait: number; next: S } | null;
  /** cuánto se espera a un humano antes de jugar por él */
  timeout?: number;
  /** cuánto «piensa» un bot */
  botWait?: number;
  seats(s: S): SeatInfo[];
  withSeats(s: S, seats: SeatInfo[]): S;
  /** lo que ve cada jugador (p. ej. sin las cartas de los demás); por defecto, todo */
  view?(s: S, seat: number): S;
}
