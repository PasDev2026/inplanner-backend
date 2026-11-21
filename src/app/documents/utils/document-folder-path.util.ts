export interface FolderPathNode {
  id_folder: string;
  name: string;
  parent_id: string | null;
}

export type FolderPathMap = Map<string, FolderPathNode>;

export function buildFolderBreadcrumb(
  folderId: string,
  pathMap: FolderPathMap,
): { id: string; name: string }[] {
  const parts: { id: string; name: string }[] = [];
  let current = pathMap.get(folderId);
  let guard = 0;

  while (current && guard < 50) {
    parts.unshift({ id: current.id_folder, name: current.name });
    current = current.parent_id ? pathMap.get(current.parent_id) : undefined;
    guard += 1;
  }

  return parts;
}

export function getFolderDepth(
  folderId: string,
  pathMap: FolderPathMap,
): number {
  let depth = 0;
  let current = pathMap.get(folderId);

  while (current?.parent_id && depth < 50) {
    depth += 1;
    current = pathMap.get(current.parent_id);
  }

  return depth;
}
