import {
  buildFolderBreadcrumb,
  getFolderDepth,
  type FolderPathMap,
} from './document-folder-path.util';

const pathMap: FolderPathMap = new Map([
  ['root', { id_folder: 'root', name: 'Documentos', parent_id: null }],
  ['area', { id_folder: 'area', name: 'Área', parent_id: 'root' }],
  ['child', { id_folder: 'child', name: 'Manuales', parent_id: 'area' }],
]);

describe('document-folder-path.util', () => {
  it('builds the breadcrumb from root to the requested folder', () => {
    expect(buildFolderBreadcrumb('child', pathMap)).toEqual([
      { id: 'root', name: 'Documentos' },
      { id: 'area', name: 'Área' },
      { id: 'child', name: 'Manuales' },
    ]);
  });

  it('returns an empty breadcrumb for an unknown folder', () => {
    expect(buildFolderBreadcrumb('missing', pathMap)).toEqual([]);
  });

  it('calculates the depth based on the parent chain', () => {
    expect(getFolderDepth('root', pathMap)).toBe(0);
    expect(getFolderDepth('area', pathMap)).toBe(1);
    expect(getFolderDepth('child', pathMap)).toBe(2);
  });
});
