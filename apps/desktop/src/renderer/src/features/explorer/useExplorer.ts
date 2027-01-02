import { useMemo, useState, type MouseEvent } from 'react';
import { type Entry, type Kind, type Section, type SortKey, type Tab, id, readEntries, vaults, folderSize } from '../../model';

export function useExplorer() {
  const [entries, setEntries] = useState<Entry[]>(readEntries);
  const [tabs, setTabs] = useState<Tab[]>([{ id: 'tab-personal', vaultId: 'personal', parentId: null }]);
  const [activeTabId, setActiveTabId] = useState('tab-personal');
  const [section, setSection] = useState<Section>('files');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('name');
  const [ascending, setAscending] = useState(true);
  const [filter, setFilter] = useState<'all' | Kind>('all');
  const [selected, setSelected] = useState<string[]>([]);
  const [focused, setFocused] = useState<string | null>(null);
  const [clipboard, setClipboard] = useState<{ ids: string[]; action: 'copy' | 'cut' } | null>(null);
  const tab = tabs.find((item) => item.id === activeTabId) ?? tabs[0];
  const vault = vaults.find((item) => item.id === tab.vaultId) ?? vaults[0];
  const path = useMemo(() => {
    const result: Entry[] = [];
    let parentId = tab.parentId;
    while (parentId) {
      const folder = entries.find((entry) => entry.id === parentId && !entry.trashed);
      if (!folder) break;
      result.unshift(folder);
      parentId = folder.parentId;
    }
    return result;
  }, [entries, tab.parentId]);
  const visible = useMemo(() => {
    let list = entries.filter((entry) => entry.vaultId === vault.id && (
      section === 'trash' ? entry.trashed : !entry.trashed && (
        section === 'files' ? entry.parentId === tab.parentId : section === 'favorites' ? entry.favorite : true
      )
    ));
    if (query.trim()) list = list.filter((entry) => entry.name.toLowerCase().includes(query.trim().toLowerCase()));
    if (filter !== 'all') list = list.filter((entry) => entry.kind === filter);
    if (section === 'recent') list.sort((a, b) => b.modified - a.modified);
    else list.sort((a, b) => {
      let comparison = sort === 'name' ? a.name.localeCompare(b.name)
        : sort === 'modified' ? a.modified - b.modified
        : sort === 'size' ? (a.kind === 'folder' ? folderSize(a.id, entries) : a.size) - (b.kind === 'folder' ? folderSize(b.id, entries) : b.size)
        : a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name);
      return ascending ? comparison : -comparison;
    });
    return section === 'recent' ? list.slice(0, 10) : list;
  }, [entries, filter, query, section, sort, ascending, tab.parentId, vault.id]);
  const focusedEntry = focused ? entries.find((entry) => entry.id === focused) ?? null : null;

  const setPath = (parentId: string | null, next: Section = 'files') => {
    setTabs((current) => current.map((item) => item.id === activeTabId ? { ...item, parentId } : item));
    setSection(next); setSelected([]); setQuery('');
  };
  const addTab = (vaultId = vault.id) => {
    const tabId = id(); setTabs((current) => [...current, { id: tabId, vaultId, parentId: null }]);
    setActiveTabId(tabId); setSection('files'); setSelected([]); setQuery('');
  };
  const closeTab = (tabId: string) => {
    if (tabs.length < 2) return;
    const index = tabs.findIndex((item) => item.id === tabId);
    const next = tabs.filter((item) => item.id !== tabId);
    setTabs(next);
    if (activeTabId === tabId) setActiveTabId(next[Math.max(0, index - 1)].id);
  };
  const create = (name: string, kind: Kind) => {
    const clean = name.trim();
    if (!clean || entries.some((entry) => !entry.trashed && entry.vaultId === vault.id && entry.parentId === tab.parentId && entry.name.toLowerCase() === clean.toLowerCase())) return false;
    const entry: Entry = { id: id(), name: clean, kind, vaultId: vault.id, parentId: tab.parentId, size: 0, modified: Date.now(), favorite: false, trashed: false };
    setEntries((current) => [...current, entry]); setFocused(entry.id); setSelected([entry.id]); return true;
  };
  const rename = (entryId: string, name: string) => {
    const clean = name.trim(); const target = entries.find((entry) => entry.id === entryId);
    if (!target || !clean || entries.some((entry) => entry.id !== entryId && !entry.trashed && entry.vaultId === target.vaultId && entry.parentId === target.parentId && entry.name.toLowerCase() === clean.toLowerCase())) return false;
    setEntries((current) => current.map((entry) => entry.id === entryId ? { ...entry, name: clean, modified: Date.now() } : entry)); return true;
  };
  const descendants = (roots: string[]) => {
    const affected = new Set(roots); let changed = true;
    while (changed) { changed = false; for (const entry of entries) if (entry.parentId && affected.has(entry.parentId) && !affected.has(entry.id)) { affected.add(entry.id); changed = true; } }
    return affected;
  };
  const trash = (ids = selected) => {
    const affected = descendants(ids); setEntries((current) => current.map((entry) => affected.has(entry.id) ? { ...entry, trashed: true, modified: Date.now() } : entry));
    setSelected([]); setFocused(null);
  };
  const restore = (entryId: string) => {
    const affected = descendants([entryId]); let parent = entries.find((entry) => entry.id === entryId);
    while (parent?.parentId) { affected.add(parent.parentId); parent = entries.find((entry) => entry.id === parent?.parentId); }
    setEntries((current) => current.map((entry) => affected.has(entry.id) ? { ...entry, trashed: false, modified: Date.now() } : entry));
  };
  const permanentlyDelete = (entryId: string) => {
    const remove = descendants([entryId]); setEntries((current) => current.filter((entry) => !remove.has(entry.id))); setFocused(null);
  };
  const emptyTrash = () => {
    const remove = new Set(entries.filter((entry) => entry.trashed && entry.vaultId === vault.id).map((entry) => entry.id));
    setEntries((current) => current.filter((entry) => !remove.has(entry.id)));
  };
  const favorite = (entryId: string) => setEntries((current) => current.map((entry) => entry.id === entryId ? { ...entry, favorite: !entry.favorite } : entry));
  const copy = (ids = selected, action: 'copy' | 'cut' = 'copy') => setClipboard({ ids, action });
  const isDescendant = (possible: string, ancestor: string) => {
    let current = entries.find((entry) => entry.id === possible);
    while (current?.parentId) { if (current.parentId === ancestor) return true; current = entries.find((entry) => entry.id === current?.parentId); }
    return false;
  };
  const paste = (destination = tab.parentId) => {
    if (!clipboard) return 'Nothing to paste';
    const destinationEntry = destination ? entries.find((entry) => entry.id === destination) : null;
    const destinationVault = destinationEntry?.vaultId ?? vault.id;
    if (clipboard.action === 'cut') {
      if (clipboard.ids.some((itemId) => itemId === destination || (destination && isDescendant(destination, itemId)))) return 'A folder cannot be moved inside itself';
      setEntries((current) => current.map((entry) => {
        if (clipboard.ids.includes(entry.id)) return { ...entry, parentId: destination, vaultId: destinationVault, modified: Date.now() };
        let parentId = entry.parentId;
        while (parentId) { if (clipboard.ids.includes(parentId)) return { ...entry, vaultId: destinationVault }; parentId = current.find((item) => item.id === parentId)?.parentId ?? null; }
        return entry;
      }));
      setClipboard(null); return 'Items moved';
    }
    const copies: Entry[] = [];
    const clone = (source: Entry, parentId: string | null, root = true): void => {
      let name = source.name;
      if (root) {
        const dot = name.lastIndexOf('.'); const stem = dot > 0 ? name.slice(0, dot) : name; const suffix = dot > 0 ? name.slice(dot) : '';
        name = stem + ' copy' + suffix; let number = 2;
        while ([...entries, ...copies].some((entry) => !entry.trashed && entry.vaultId === destinationVault && entry.parentId === parentId && entry.name.toLowerCase() === name.toLowerCase())) name = stem + ' copy ' + number++ + suffix;
      }
      const cloneId = id(); copies.push({ ...source, id: cloneId, parentId, vaultId: destinationVault, name, modified: Date.now(), trashed: false });
      if (source.kind === 'folder') entries.filter((entry) => entry.parentId === source.id && !entry.trashed).forEach((child) => clone(child, cloneId, false));
    };
    clipboard.ids.forEach((itemId) => { const source = entries.find((entry) => entry.id === itemId); if (source) clone(source, destination); });
    setEntries((current) => [...current, ...copies]); return 'Items copied';
  };
  const move = (entryId: string, destination: string | null) => {
    if (entryId === destination || (destination && isDescendant(destination, entryId))) return false;
    const destinationEntry = destination ? entries.find((entry) => entry.id === destination) : null; const destinationVault = destinationEntry?.vaultId ?? vault.id;
    setEntries((current) => current.map((entry) => {
      if (entry.id === entryId) return { ...entry, parentId: destination, vaultId: destinationVault, modified: Date.now() };
      let parentId = entry.parentId;
      while (parentId) { if (parentId === entryId) return { ...entry, vaultId: destinationVault }; parentId = current.find((item) => item.id === parentId)?.parentId ?? null; }
      return entry;
    })); return true;
  };
  const select = (entryId: string, event?: MouseEvent<HTMLDivElement>) => {
    setFocused(entryId);
    if (event?.ctrlKey || event?.metaKey) setSelected((current) => current.includes(entryId) ? current.filter((item) => item !== entryId) : [...current, entryId]);
    else if (event?.shiftKey && selected.length) { const start = visible.findIndex((entry) => entry.id === selected[selected.length - 1]); const end = visible.findIndex((entry) => entry.id === entryId); setSelected(visible.slice(Math.min(start, end), Math.max(start, end) + 1).map((entry) => entry.id)); }
    else setSelected([entryId]);
  };
  const importNames = (files: FileList | null) => {
    if (!files?.length) return 0;
    const added = Array.from(files).map((file) => ({ id: id(), name: file.name, kind: 'file' as const, vaultId: vault.id, parentId: tab.parentId, size: file.size, modified: Date.now(), favorite: false, trashed: false }));
    setEntries((current) => [...current, ...added]); setSelected(added.map((entry) => entry.id)); setFocused(added[0]?.id ?? null); return added.length;
  };
  return { entries, setEntries, tabs, activeTabId, setActiveTabId, tab, vault, path, visible, section, setSection, query, setQuery, sort, setSort, ascending, setAscending, filter, setFilter, selected, setSelected, focused, setFocused, focusedEntry, clipboard, setClipboard, setPath, addTab, closeTab, create, rename, trash, restore, permanentlyDelete, emptyTrash, favorite, copy, paste, move, select, importNames };
}
