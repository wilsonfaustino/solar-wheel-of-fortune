import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SelectionRecord } from '../types/name';
import { exportToCSV, exportToJSON } from './export';

interface MockLink {
  href: string;
  download: string;
  click: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
}

const mockRecords: SelectionRecord[] = [
  {
    id: '1',
    nameId: 'name-1',
    nameValue: 'ALICE',
    listId: 'list-1',
    timestamp: '2024-12-10T10:00:00.000Z',
  },
  {
    id: '2',
    nameId: 'name-2',
    nameValue: 'BOB',
    listId: 'list-1',
    timestamp: '2024-12-10T10:05:00.000Z',
  },
  {
    id: '3',
    nameId: 'name-3',
    nameValue: 'CHARLIE',
    listId: 'list-1',
    timestamp: '2024-12-10T10:10:00.000Z',
  },
];

describe('Export Utilities', () => {
  let createdBlobContent: string[] = [];
  let blobType: string = '';
  let mockLink: MockLink;

  beforeEach(() => {
    createdBlobContent = [];
    blobType = '';

    // Mock Blob to capture content
    class MockBlob {
      parts: string[];
      options: Record<string, string>;

      constructor(parts: string[], options: Record<string, string>) {
        this.parts = parts;
        this.options = options;
        createdBlobContent = parts;
        blobType = options.type;
      }
    }

    vi.stubGlobal('Blob', MockBlob);
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    mockLink = { href: '', download: '', click: vi.fn(), remove: vi.fn() };
    vi.spyOn(document, 'createElement').mockReturnValue(mockLink as unknown as HTMLElement);
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => mockLink as unknown as Node);
    vi.spyOn(document.body, 'removeChild').mockImplementation(() => mockLink as unknown as Node);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('exportToCSV', () => {
    it('should format records as CSV with headers', () => {
      exportToCSV(mockRecords, 'test.csv');
      const csvContent = createdBlobContent[0];

      expect(csvContent).toContain('name,timestamp,list_id');
    });

    it('should include all records as rows', () => {
      exportToCSV(mockRecords, 'test.csv');
      const csvContent = createdBlobContent[0];

      expect(csvContent).toContain('ALICE');
      expect(csvContent).toContain('BOB');
      expect(csvContent).toContain('CHARLIE');
    });

    it.each([
      ['commas', 'ALICE, BOB', '"ALICE, BOB"'],
      ['quotes', 'CHARLIE "CHUCK" BROWN', '"CHARLIE ""CHUCK"" BROWN"'],
      ['newlines', 'MULTI\nLINE\nNAME', '"MULTI\nLINE\nNAME"'],
    ])('should escape CSV fields with %s', (_kind, nameValue, expected) => {
      exportToCSV([{ ...mockRecords[0], nameValue }], 'test.csv');

      expect(createdBlobContent[0]).toContain(expected);
    });

    it('should handle empty records array', () => {
      exportToCSV([], 'empty.csv');
      const csvContent = createdBlobContent[0];

      expect(csvContent).toBe('name,timestamp,list_id');
    });

    it('should set correct Blob type for CSV', () => {
      exportToCSV(mockRecords, 'test.csv');

      expect(blobType).toBe('text/csv;charset=utf-8;');
    });

    it('should trigger createObjectURL for download', () => {
      exportToCSV(mockRecords, 'test.csv');

      expect(URL.createObjectURL).toHaveBeenCalled();
    });
  });

  describe('exported text', () => {
    const EXPECTED_CSV = [
      'name,timestamp,list_id',
      'ALICE,2024-12-10T10:00:00.000Z,list-1',
      'BOB,2024-12-10T10:05:00.000Z,list-1',
      'CHARLIE,2024-12-10T10:10:00.000Z,list-1',
    ].join('\n');

    const EXPECTED_JSON = `{
  "metadata": {
    "exportDate": "2026-03-04T10:00:00.000Z",
    "totalRecords": 1,
    "format": "selection-history-v1"
  },
  "records": [
    {
      "id": "1",
      "nameId": "name-1",
      "nameValue": "ALICE",
      "listId": "list-1",
      "timestamp": "2024-12-10T10:00:00.000Z"
    }
  ]
}`;

    it('should write the same CSV text as before timestamps became ISO strings', () => {
      exportToCSV(mockRecords, 'test.csv');

      expect(createdBlobContent[0]).toBe(EXPECTED_CSV);
    });

    it('should write the same JSON text as before timestamps became ISO strings', () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2026-03-04T10:00:00Z'));

      exportToJSON(mockRecords.slice(0, 1), 'test.json');

      expect(createdBlobContent[0]).toBe(EXPECTED_JSON);
    });
  });

  describe('default filename', () => {
    it.each([
      ['csv', exportToCSV],
      ['json', exportToJSON],
    ] as const)('should name a %s export with the current day', (extension, exportRecords) => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2026-03-04T10:00:00Z'));

      exportRecords(mockRecords);

      expect(mockLink.download).toBe(`selections_2026-03-04.${extension}`);
    });
  });

  describe('exportToJSON', () => {
    it('should format records as valid JSON', () => {
      exportToJSON(mockRecords, 'test.json');
      const jsonContent = createdBlobContent[0];

      expect(() => JSON.parse(jsonContent)).not.toThrow();
    });

    it('should include metadata with export date and record count', () => {
      exportToJSON(mockRecords, 'test.json');
      const jsonContent = createdBlobContent[0];
      const data = JSON.parse(jsonContent);

      expect(new Date(data.metadata.exportDate).toISOString()).toBe(data.metadata.exportDate);
      expect(data.metadata.totalRecords).toBe(3);
      expect(data.metadata.format).toBe('selection-history-v1');
    });

    it('should convert timestamps to ISO strings', () => {
      exportToJSON(mockRecords, 'test.json');
      const jsonContent = createdBlobContent[0];
      const data = JSON.parse(jsonContent);

      expect(data.records[0].timestamp).toBe('2024-12-10T10:00:00.000Z');
      expect(typeof data.records[0].timestamp).toBe('string');
    });

    it('should include all record fields', () => {
      exportToJSON(mockRecords, 'test.json');
      const jsonContent = createdBlobContent[0];
      const data = JSON.parse(jsonContent);

      const record = data.records[0];
      expect(record.id).toBe('1');
      expect(record.nameId).toBe('name-1');
      expect(record.nameValue).toBe('ALICE');
      expect(record.listId).toBe('list-1');
    });

    it('should write only the known record fields, even for records saved with removed ones', () => {
      const savedRecord = { ...mockRecords[0], sessionId: '', spinDuration: 0 } as SelectionRecord;
      exportToJSON([savedRecord], 'test.json');
      const data = JSON.parse(createdBlobContent[0]);

      expect(Object.keys(data.records[0])).toEqual([
        'id',
        'nameId',
        'nameValue',
        'listId',
        'timestamp',
      ]);
    });

    it('should be pretty-printed (formatted JSON)', () => {
      exportToJSON(mockRecords, 'test.json');
      const jsonContent = createdBlobContent[0];

      expect(jsonContent).toContain('\n');
      expect(jsonContent).toContain('  ');
    });

    it('should handle empty records array', () => {
      exportToJSON([], 'empty.json');
      const jsonContent = createdBlobContent[0];
      const data = JSON.parse(jsonContent);

      expect(data.records).toEqual([]);
      expect(data.metadata.totalRecords).toBe(0);
    });

    it('should handle special characters in names', () => {
      const records = [
        { ...mockRecords[0], nameValue: 'ALICE, BOB' },
        { ...mockRecords[1], nameValue: 'CHARLIE "CHUCK" BROWN' },
        { ...mockRecords[2], nameValue: 'MULTI\nLINE\nNAME' },
      ];
      exportToJSON(records, 'test.json');
      const jsonContent = createdBlobContent[0];
      const data = JSON.parse(jsonContent);

      expect(data.records[0].nameValue).toBe('ALICE, BOB');
      expect(data.records[1].nameValue).toBe('CHARLIE "CHUCK" BROWN');
      expect(data.records[2].nameValue).toContain('\n');
    });

    it('should set correct Blob type for JSON', () => {
      exportToJSON(mockRecords, 'test.json');

      expect(blobType).toBe('application/json;charset=utf-8;');
    });

    it('should trigger createObjectURL for download', () => {
      exportToJSON(mockRecords, 'test.json');

      expect(URL.createObjectURL).toHaveBeenCalled();
    });

    it('should revoke blob URL after download', () => {
      exportToJSON(mockRecords, 'test.json');

      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    });
  });
});
