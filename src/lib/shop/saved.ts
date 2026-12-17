
import {parseCreation,type Creation} from '../../components/builder/catalog.ts';

export type SavedTree = {id:string; name:string; creation:Creation};
const key = 'mct-saved-trees-v1';

export function readTrees() {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((item:SavedTree) => {
      const creation = parseCreation(item?.creation);
      return creation && typeof item.name === 'string' && typeof item.id === 'string' ? [{id:item.id,name:item.name,creation}] : [];
    });
  } catch { return []; }
}

export function writeTrees(trees:SavedTree[]) {
  try { localStorage.setItem(key,JSON.stringify(trees)); return true; }
  catch { return false; }
}

export function importLegacyTree() {
  const trees = readTrees();
  try {
    if (localStorage.getItem(key)) return trees;
    const raw = localStorage.getItem('christmas-creation');
    const creation = raw ? parseCreation(JSON.parse(raw)) : null;
    if (!creation) return trees;
    const imported = [{id:'legacy',name:'Minha árvore anterior',creation},...trees];
    return writeTrees(imported) ? imported : trees;
  } catch { return trees; }
}


