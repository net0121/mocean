// every message that crosses the websocket, shared by the server and the game

type Role = 'owner' | 'dev' | null;

// x, y, vx, vy, angle, size, bodyColour, finColour, inCave
type PlayerState = [number, number, number, number, number, number, number, number, number];
// shared dungeon: cave id, boss health (0-1), dead guard ids, [guard id, health]
interface CoState { c:number; b:number; d:number[]; g:[number, number][] }
type SnapRow = [id: number, ...state: PlayerState];

interface PlayerInfo {
  id: number;
  name: string;
  s?: PlayerState | null;
  typing?: boolean;
  pvp?: boolean;
}

type ClientMessage =
  | { t:'join'; name:string; key:string; token:string }
  | { t:'watch' }
  | { t:'ping'; ts:number }
  | { t:'s'; s:PlayerState }
  | { t:'chat'; text:string }
  | { t:'typing'; on:boolean }
  | { t:'perm'; action:'grant' | 'revoke' | 'list'; name?:string }
  | { t:'name'; name:string; key:string }
  | { t:'pvp'; on:boolean }
  | { t:'shot'; x:number; y:number; vx:number; vy:number; kind:'bubble' | 'star' | 'orb' | 'buddy' }
  | { t:'hit'; id:number; dmg:number }
  | { t:'down'; by:number }
  | { t:'party'; a:'invite' | 'accept' | 'leave' | 'list' | 'keep'; name?:string }
  | { t:'co'; s:CoState }
  | { t:'caves'; c:number[] };

type ServerMessage =
  | { t:'watching'; n:number; players:PlayerInfo[] }
  | { t:'welcome'; id:number; name:string; role:Role; n:number; players:PlayerInfo[] }
  | { t:'role'; role:Role }
  | { t:'join'; p:PlayerInfo; n:number }
  | { t:'leave'; id:number; n:number }
  | { t:'name'; id:number; name:string }
  | { t:'typing'; id:number; on:boolean }
  | { t:'snap'; p:SnapRow[] }
  | { t:'chat'; id:number; name:string; text:string }
  | { t:'pong'; ts:number }
  | { t:'sys'; text:string }
  | { t:'party'; m:string[]; c:number[]; k:boolean; seed:number }
  | { t:'co'; s:CoState }
  | { t:'err'; text:string }
  | { t:'pvp'; id:number; on:boolean }
  | { t:'shot'; x:number; y:number; vx:number; vy:number; kind:'bubble' | 'star' | 'orb' | 'buddy' }
  | { t:'hurt'; by:number; dmg:number; x:number; y:number };
