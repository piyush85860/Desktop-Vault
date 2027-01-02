export type Kind = 'folder' | 'file';
export type Section = 'files' | 'recent' | 'favorites' | 'trash';
export type SortKey = 'name' | 'modified' | 'size' | 'type';
export type Vault = { id: string; name: string; color: string; used: string; total: string };
export type Entry = { id: string; name: string; kind: Kind; vaultId: string; parentId: string | null; size: number; modified: number; favorite: boolean; trashed: boolean };
export type Tab = { id: string; vaultId: string; parentId: string | null };
export const vaults: Vault[] = [
  { id: 'personal', name: 'Personal', color: 'violet', used: '8.4 GB', total: '20 GB' },
  { id: 'work', name: 'Work', color: 'blue', used: '3.1 GB', total: '10 GB' },
  { id: 'archive', name: 'Archive', color: 'amber', used: '1.8 GB', total: '16 GB' },
];
const now = Date.now();
export const starterEntries: Entry[] = [
  { id:'p-docs',name:'Documents',kind:'folder',vaultId:'personal',parentId:null,size:0,modified:now-7200000,favorite:true,trashed:false },
  { id:'p-photos',name:'Pictures',kind:'folder',vaultId:'personal',parentId:null,size:0,modified:now-72000000,favorite:false,trashed:false },
  { id:'p-projects',name:'Videos',kind:'folder',vaultId:'personal',parentId:null,size:0,modified:now-259200000,favorite:false,trashed:false },
  { id:'p-shared',name:'Games',kind:'folder',vaultId:'personal',parentId:null,size:0,modified:now-691200000,favorite:false,trashed:false },
  { id:'p-downloads',name:'Downloads',kind:'folder',vaultId:'personal',parentId:null,size:0,modified:now-180000000,favorite:false,trashed:false },
  { id:'w-projects',name:'Projects',kind:'folder',vaultId:'work',parentId:null,size:0,modified:now-18000000,favorite:true,trashed:false },
  { id:'w-reports',name:'Reports',kind:'folder',vaultId:'work',parentId:null,size:0,modified:now-86400000,favorite:false,trashed:false },
  { id:'w-assets',name:'Brand assets',kind:'folder',vaultId:'work',parentId:null,size:0,modified:now-259200000,favorite:false,trashed:false },
  { id:'a-backup',name:'Backups',kind:'folder',vaultId:'archive',parentId:null,size:0,modified:now-1036800000,favorite:false,trashed:false },
];
export function readEntries(): Entry[] {
  try {
    const raw = localStorage.getItem('desktop-locker-demo-metadata-v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const sampleFiles = new Set(['p-report', 'p-notes', 'p-budget', 'p-trip', 'p-house', 'p-plan', 'p-receipt', 'w-roadmap', 'w-brief', 'w-sheet', 'a-photos']);
        const renamed = parsed.filter((entry) => !sampleFiles.has(entry.id)).map((entry) => entry.vaultId === 'personal' && entry.parentId === null && entry.id === 'p-photos' && entry.name === 'Photos' ? { ...entry, name: 'Pictures' } : entry.vaultId === 'personal' && entry.parentId === null && entry.id === 'p-projects' && entry.name === 'Projects' ? { ...entry, name: 'Videos' } : entry.vaultId === 'personal' && entry.parentId === null && entry.id === 'p-shared' && entry.name === 'Shared with me' ? { ...entry, name: 'Games' } : entry);
        if (!renamed.some((entry) => entry.id === 'p-downloads')) renamed.push({ id:'p-downloads',name:'Downloads',kind:'folder',vaultId:'personal',parentId:null,size:0,modified:Date.now(),favorite:false,trashed:false });
        return renamed;
      }
    }
  } catch { /* use starter data */ }
  return starterEntries;
}
export function id() { return crypto.randomUUID?.() ?? `node-${Date.now()}-${Math.random().toString(16).slice(2)}`; }
export function ext(name: string) { const dot = name.lastIndexOf('.'); return dot > 0 ? name.slice(dot + 1).toLowerCase() : ''; }
export function sizeLabel(n: number) { if (n < 1000) return `${n} B`; if (n < 1e6) return `${(n/1000).toFixed(n < 100000 ? 1 : 0)} KB`; if (n < 1e9) return `${(n/1e6).toFixed(n < 1e7 ? 1 : 0)} MB`; return `${(n/1e9).toFixed(1)} GB`; }
export function relativeDate(t: number) { const m = Math.floor((Date.now()-t)/60000); if (m < 1) return 'Just now'; if (m < 60) return `${m} min ago`; const h = Math.floor(m/60); if (h < 24) return `${h} hr ago`; const d = Math.floor(h/24); if (d === 1) return 'Yesterday'; if (d < 7) return `${d} days ago`; return new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric'}); }
export function folderSize(id: string, entries: Entry[]): number { return entries.reduce((sum,e) => e.trashed || e.parentId !== id ? sum : sum + (e.kind === 'folder' ? folderSize(e.id,entries) : e.size),0); }
