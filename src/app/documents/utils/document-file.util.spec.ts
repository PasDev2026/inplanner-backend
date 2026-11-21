import {
  buildContentDisposition,
  getFileExtension,
  isAllowedDocumentFile,
  normalizeFileName,
  validateFolderName,
} from './document-file.util';

describe('document-file.util', () => {
  describe('isAllowedDocumentFile', () => {
    it('accepts a PDF with the correct MIME type', () => {
      expect(isAllowedDocumentFile('manual.pdf', 'application/pdf')).toBe(true);
    });

    it('accepts a DOCX with the correct MIME type', () => {
      expect(
        isAllowedDocumentFile(
          'manual.docx',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ),
      ).toBe(true);
    });

    it('rejects executables', () => {
      expect(
        isAllowedDocumentFile('virus.exe', 'application/octet-stream'),
      ).toBe(false);
    });

    it('rejects a valid extension with an invalid MIME type', () => {
      expect(isAllowedDocumentFile('manual.pdf', 'text/plain')).toBe(false);
    });
  });

  describe('validateFolderName', () => {
    it('trims a valid name', () => {
      expect(validateFolderName('  Recursos Humanos  ')).toBe(
        'Recursos Humanos',
      );
    });

    it('rejects empty names', () => {
      expect(() => validateFolderName('   ')).toThrow();
    });

    it('rejects path separators', () => {
      expect(() => validateFolderName('RRHH/Manuales')).toThrow();
      expect(() => validateFolderName('RRHH\\Manuales')).toThrow();
    });

    it('rejects parent directory references', () => {
      expect(() => validateFolderName('..')).toThrow();
    });
  });

  describe('file naming helpers', () => {
    it('lowercases the extension', () => {
      expect(getFileExtension('Manual.PDF')).toBe('.pdf');
    });

    it('removes control characters and path separators', () => {
      expect(normalizeFileName('Manual\u0000 de\nOperaciones.pdf')).toBe(
        'Manual de Operaciones.pdf',
      );
      expect(normalizeFileName('../manual.pdf')).toBe('..-manual.pdf');
    });
  });

  describe('buildContentDisposition', () => {
    it('builds an attachment header with UTF-8 filename', () => {
      const header = buildContentDisposition(
        'download',
        'Manual de Operación.docx',
      );

      expect(header).toContain('attachment;');
      expect(header).toContain("filename*=UTF-8''");
      expect(header).toContain('Manual de Operaci');
    });

    it('builds an inline header for previews', () => {
      const header = buildContentDisposition('preview', 'manual.pdf');
      expect(header.startsWith('inline;')).toBe(true);
    });
  });
});
